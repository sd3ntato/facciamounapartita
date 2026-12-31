import type { Plugin } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

export type Words = Readonly<Record<string, string>>;
export type Dictionary = Readonly<Record<string, Words>>;

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ITALIAN = /[àèéìòù]|\b(?:il|la|lo|le|gli|un|una|di|da|del|della|con|per|non|che|chi|si|hai|ha|sono|tu|voi|noi|tocca|gioca|carta|carte|mano|partita|vinto|perso|scegli|manca|prende|prendi|aspetta|chiudi|riprova|altri|mazzo|tavolo|fino|su|dal|dalla|dai|dagli|al|alla|agli|nel|nella|delle|dei|degli|ti|mi|ci|vi|poi|ancora|ora|oggi|domani|punti|punto|mossa|mosse|tuo|tua|ogni|questo|questa|quale|quanto|nessun|senza|dopo|prima|sei|vince|vinci|nuova|nuovo|torna|esci|entra)\b/iu;
const NAME = /^[^\s’]*[-/.][^\s’]*$/u;
const FILES = 'folder';
const TAGS = /<(?:script|style|svg)[\s\S]*?<\/(?:script|style|svg)>|<[^>]+>|[^<]+/gu;
const SHOWN = /\b(title|aria-label|placeholder|content|alt)="([^"]*)"/gu;

type Text = ts.StringLiteral | ts.NoSubstitutionTemplateLiteral | ts.TemplateExpression;

function isText(node: ts.Node): node is Text {
  return ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node);
}

function keyOf(node: Text): string {
  return ts.isTemplateExpression(node) ? node.head.text + node.templateSpans.map(({ literal }, index) => `{${String(index)}}${literal.text}`).join('') : node.text;
}

function silent(node: ts.Node): boolean {
  return (ts.isPropertyAssignment(node) && node.name.getText() === FILES) || ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node) || (ts.isNewExpression(node) && node.expression.getText() === 'Error');
}

function escaped(text: string): string {
  return text.replaceAll(/[\\`]|\$\{/gu, found => `\\${found}`);
}

export function translated(file: string, source: string, words: Words): string {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const used = new Set<string>();
  const written = (node: ts.Node): string => {
    return isText(node) ? said(node) : pieced(node, node.getStart());
  };
  const pieced = (node: ts.Node, from: number): string => {
    if (silent(node)) return source.slice(from, node.end);
    let text = '';
    let at = from;
    ts.forEachChild(node, child => {
      text += source.slice(at, child.getStart()) + written(child);
      at = child.end;
    });
    return text + source.slice(at, node.end);
  };
  const said = (node: Text): string => {
    const key = keyOf(node);
    const word = words[key];
    if (word === undefined) {
      if (ITALIAN.test(key) && !NAME.test(key)) throw new Error(`${file} says "${key}", which has no translation`);
      return pieced(node, node.getStart());
    }
    used.add(key);
    const spans = ts.isTemplateExpression(node) ? node.templateSpans : [];
    const parts = word.split(/\{(\d+)\}/u).map((part, index) => {
      if (index % 2 === 0) return escaped(part);
      const span = spans[Number(part)];
      if (span === undefined) throw new Error(`${file}: "${word}" has no place for {${part}}`);
      return `\${${written(span.expression)}}`;
    });
    return `\`${parts.join('')}\``;
  };
  const text = pieced(tree, 0);
  const idle = Object.keys(words).filter(key => !used.has(key));
  if (idle.length > 0) throw new Error(`${file} never says ${idle.map(key => `"${key}"`).join(', ')}`);
  return text;
}

export function speaking(dictionary: Dictionary, wording: URL): Plugin {
  return {
    name: 'abroad',
    setup: builder => {
      builder.onResolve({ filter: /\/wording\.ts$/ }, () => ({ path: fileURLToPath(wording) }));
      builder.onLoad({ filter: /\/src\/.*\.ts$/ }, async ({ path }) => {
        const file = relative(ROOT, path);
        return { contents: translated(file, await readFile(path, 'utf8'), dictionary[file] ?? {}), loader: 'ts' };
      });
    },
  };
}

function worded(text: string, words: Words): string {
  const key = text.trim();
  if (!/\p{L}/u.test(key.replaceAll(/\{\{\w+\}\}|&\w+;/gu, ''))) return text;
  const word = words[key];
  if (word === undefined) throw new Error(`the page says "${key}", which has no translation`);
  return text.replace(key, () => word);
}

export function translatedPage(html: string, words: Words): string {
  return html.replaceAll(TAGS, piece => {
    if (!piece.startsWith('<')) return worded(piece, words);
    if (piece.startsWith('<svg') || piece.startsWith('<style')) return piece;
    return piece.replaceAll(SHOWN, (whole, name: string, text: string) => (words[text] === undefined && !ITALIAN.test(text) ? whole : `${name}="${worded(text, words)}"`));
  });
}
