import type { Studied } from '../src/game/kin.ts';
import type { Theme } from '../src/review/report.ts';

export interface Strategy {
  readonly heading: string;
  readonly description: string;
  readonly intro: string;
  readonly themes: readonly Theme[];
}

const PILE_RISK = 'Guarda anche chi gioca dopo di te: quello che scarti può prenderlo.';

export const STRATEGIES: Readonly<Record<Studied, Strategy>> = {
  briscola: {
    heading: 'Strategia della Briscola: esercizi interattivi',
    description: 'Come si vince a Briscola: con cosa uscire, quando usare le briscole e quando prendere con i carichi. Esercizi sul tavolo, con la mossa migliore spiegata.',
    intro: 'I punti in tutto sono 120, e più di due terzi stanno negli assi e nei 3. La partita si decide su chi li porta a casa.',
    themes: [
      { id: 'uscire', title: 'con cosa uscire', text: 'Di mano conviene quasi sempre un liscio: 2, 4, 5, 6 o 7 non di briscola. Un asso o un 3 giocato per primo si perde contro qualsiasi briscola.' },
      { id: 'lasciare', title: 'quando lasciare la presa', text: 'Su una carta da zero o due punti spesso è meglio rispondere con un liscio e tenere briscole e carichi. Chi risponde vede già la carta dell’altro: è il momento di risparmiare.' },
      { id: 'carichi', title: 'quando prendere con un carico', text: 'Rispondere con l’asso o il 3 del seme giocato porta a casa 10 o 11 punti senza rischio, se dopo di te non gioca nessuno. In quattro, invece, conta chi deve ancora giocare.' },
      { id: 'briscole', title: 'quando usare la briscola', text: 'Sui carichi dell’avversario sì, e con la briscola più piccola che basta. L’asso e il 3 di briscola servono alla fine, quando il mazzo è finito e si sa cosa resta in giro.' },
    ],
  },
  'briscola-in-5': {
    heading: 'Strategia della Briscola in 5: chiamata ed esercizi',
    description: 'Briscola in 5, o briscola chiamata: quando chiamare, quale seme scegliere e come giocare le prese. Esercizi interattivi con la mossa migliore.',
    intro: 'Chi vince la chiamata gioca con un compagno che gli altri non conoscono, e in due contro tre servono 61 punti.',
    themes: [
      { id: 'chiamare', title: 'chiamare o passare', text: 'Per chiamare serve un seme lungo, con almeno una carta forte, e qualche liscio negli altri semi. Scendere troppo per vincere l’asta vuol dire avere un compagno debole.' },
      { id: 'uscire', title: 'con cosa uscire', text: 'Uscire con una carta da poco obbliga gli altri a scoprirsi, e chi butta punti su qualcuno spesso dice da che parte sta.' },
      { id: 'lasciare', title: 'dove mettere i lisci', text: 'Se non sai chi sta vincendo la presa per te, metti una carta senza punti. Un carico regalato alla squadra sbagliata pesa il doppio.' },
      { id: 'briscole', title: 'quando usare la briscola', text: 'In cinque ogni presa può valere molto: una briscola giocata per ultimo prende sicuro, giocata per prima può essere superata da altri quattro.' },
    ],
  },
  scopa: {
    heading: 'Strategia della Scopa: esercizi interattivi',
    description: 'Come si vince a Scopa: quale presa scegliere, che cosa lasciare in tavola e come non regalare scope. Esercizi sul tavolo, con la mossa migliore spiegata.',
    intro: 'A ogni mano ci sono quattro punti fissi, carte, denari, settebello e primiera, più le scope. I 7 aiutano in quasi tutti.',
    themes: [
      { id: 'prendere', title: 'quale presa scegliere', text: 'Prima il 7 di denari, poi gli altri 7 e i denari, poi il numero di carte. A parità, guarda che cosa resta in tavola dopo.' },
      { id: 'lasciare', title: 'che cosa lasciare in tavola', text: 'Se la somma delle carte in tavola passa 10, chi gioca dopo non può fare scopa. Se non puoi prendere, cala una carta che porti il totale sopra il 10.' },
      { id: 'vuota', title: 'quando la tavola è vuota', text: 'Qualunque carta giochi può diventare una scopa. Cala un valore di cui hai un’altra copia o di cui ne sono già uscite: è più difficile che l’altro ce l’abbia.' },
    ],
  },
  'scopa-a-15': {
    heading: 'Strategia della Scopa a 15: esercizi interattivi',
    description: 'Come si gioca bene a Scopa a 15: cercare la presa più ricca, lasciare in tavola totali scomodi e difendersi dalle scope. Esercizi interattivi.',
    intro: 'Si prende solo quando la carta giocata e quelle in tavola fanno 15 insieme, quindi conta sempre quanto manca.',
    themes: [
      { id: 'prendere', title: 'quale presa scegliere', text: 'Spesso i modi di fare 15 sono più di uno. Scegli quello con il settebello, i 7, i denari o più carte.' },
      { id: 'lasciare', title: 'che cosa lasciare in tavola', text: 'Chi gioca dopo fa scopa se alla tavola intera manca da 1 a 10 per arrivare a 15. Sotto 5 o da 15 in su la scopa non si può fare.' },
      { id: 'vuota', title: 'quando la tavola è vuota', text: 'Con una carta sotto il 5 in tavola nessuno arriva a 15 con una carta sola: è l’uscita più sicura.' },
    ],
  },
  'asso-piglia-tutto': {
    heading: 'Strategia di Asso piglia tutto: esercizi interattivi',
    description: 'Quando giocare l’asso, quale presa scegliere e che cosa lasciare in tavola ad Asso piglia tutto. Esercizi interattivi con la mossa migliore.',
    intro: 'È una scopa con quattro assi che portano via tutta la tavola. Il punto è usarli quando in tavola c’è qualcosa che vale.',
    themes: [
      { id: 'prendere', title: 'quale presa scegliere', text: 'Con l’asso in mano non c’è fretta: aspetta una tavola con molte carte, un 7 o dei denari. Con le altre carte valgono le regole della scopa.' },
      { id: 'lasciare', title: 'che cosa lasciare in tavola', text: 'Finché ci sono assi in giro una tavola ricca è un rischio. Non lasciare lì i 7 e i denari.' },
      { id: 'vuota', title: 'quando la tavola è vuota', text: 'Cala una carta che vale poco: se l’altro la prende perdi il meno possibile.' },
    ],
  },
  'scopone-scientifico': {
    heading: 'Strategia dello Scopone scientifico: esercizi interattivi',
    description: 'Scopone scientifico: che cosa giocare di mano, quale presa scegliere e come non aprire la tavola agli avversari. Esercizi interattivi.',
    intro: 'Le carte sono tutte in mano dall’inizio: ogni valore ha quattro copie, e contarle dice che cosa possono avere gli altri.',
    themes: [
      { id: 'vuota', title: 'quando la tavola è vuota', text: 'Gioca un valore di cui hai due o tre carte: chi viene dopo ha meno probabilità di avere la quarta, e il tuo compagno può darti una mano.' },
      { id: 'prendere', title: 'quale presa scegliere', text: 'Accoppiare i 7 e i denari viene prima del numero di carte. Chi ha il mazziere in squadra vuole che i valori restino pari fino alla fine.' },
      { id: 'lasciare', title: 'che cosa lasciare in tavola', text: 'Dopo di te gioca un avversario. Un totale sopra 10 gli toglie la scopa e lascia il problema a lui.' },
    ],
  },
  cirulla: {
    heading: 'Strategia della Cirulla: esercizi interattivi',
    description: 'Cirulla: scegliere tra le prese a somma e a 15, usare l’asso e difendersi dalle scope. Esercizi interattivi con la mossa migliore.',
    intro: 'Si prende con la carta uguale, con la somma o facendo 15, e l’asso prende tutto: le scope sono molte di più che a scopa.',
    themes: [
      { id: 'prendere', title: 'quale presa scegliere', text: 'Con tre modi di prendere conviene guardarli tutti. La scopa vale quasi sempre la pena, poi vengono il settebello, i denari e la scala.' },
      { id: 'lasciare', title: 'che cosa lasciare in tavola', text: 'Qui un totale sopra 10 non basta: fino a 14 si può ancora spazzare con il 15. Da 15 in su resta solo l’asso.' },
      { id: 'vuota', title: 'quando la tavola è vuota', text: 'Una carta da 5 in su si prende con la carta uguale e anche con quella che fa 15. Una bassa è un po’ più sicura.' },
    ],
  },
  rubamazzo: {
    heading: 'Strategia di Rubamazzo: esercizi interattivi',
    description: 'Rubamazzo: quando rubare, quando prendere dalla tavola e come proteggere il proprio mazzo. Esercizi interattivi.',
    intro: 'Vince chi ha più carte alla fine. Il mazzo si ruba con una carta uguale a quella in cima, quindi conta che cosa lasci sopra al tuo.',
    themes: [
      { id: 'prendere', title: 'rubare o prendere', text: 'Il mazzo dell’altro vale più di qualunque presa dalla tavola, soprattutto quando è alto.' },
      { id: 'lasciare', title: 'quale carta calare', text: 'Se non prendi niente, cala un valore già uscito più volte: è più difficile che l’altro lo abbia in mano.' },
    ],
  },
  tressette: {
    heading: 'Strategia del Tressette: esercizi interattivi',
    description: 'Come si gioca bene a Tressette: da quale seme uscire, quando prendere e che cosa scartare. Esercizi interattivi con la mossa migliore spiegata.',
    intro: 'Le carte più forti sono 3, 2 e asso, e non c’è briscola: chi ha un seme lungo, quando gli altri lo finiscono, prende con qualunque carta.',
    themes: [
      { id: 'uscire', title: 'da dove uscire', text: 'Si esce dal seme in cui si è lunghi e forti. Con il 3 in mano si può tirare e vedere che cosa cade; con l’asso da solo meglio aspettare che escano 3 e 2.' },
      { id: 'rispondere', title: 'prendere o no', text: 'L’asso vale un punto intero, le figure, il 2 e il 3 un terzo. Metti punti quando la presa è tua o del compagno, altrimenti la carta più povera.' },
      { id: 'scartare', title: 'che cosa scartare', text: 'Quando non hai il seme butta dai semi corti e deboli. Se sta prendendo il compagno, invece, dagli i punti.' },
    ],
  },
  'tressette-a-perdere': {
    heading: 'Strategia del Tressette a perdere: esercizi interattivi',
    description: 'Tressette a perdere, o traversone: come liberarsi delle carte alte, da dove uscire e a chi dare i punti. Esercizi interattivi.',
    intro: 'Vince chi fa meno punti. Gli assi pesano più di tutto, e le carte alte sono quelle che ti fanno prendere.',
    themes: [
      { id: 'uscire', title: 'da dove uscire', text: 'Esci con una carta bassa, di un seme in cui gli altri hanno ancora carte: qualcuno sarà costretto a superarla.' },
      { id: 'rispondere', title: 'stare sotto', text: 'Se puoi, metti la carta più alta che non prende. Se devi prendere per forza, usa la più alta che hai: tanto la presa è già tua.' },
      { id: 'scartare', title: 'a chi dare gli assi', text: 'Senza il seme di uscita sei libero: è il momento di liberarsi di assi e 3.' },
    ],
  },
  'peppa-tencia': {
    heading: 'Strategia della Peppa tencia: esercizi interattivi',
    description: 'Peppa tencia: quali carte passare, da dove uscire e a chi dare la donna di picche. Esercizi interattivi con la mossa migliore.',
    intro: 'Ogni mano vale 36 punti e nessuno li vuole. Tredici stanno in una carta sola, la donna di picche: quasi tutto il gioco è sapere dove si trova.',
    themes: [
      { id: 'give', title: 'quali carte passare', text: 'Via la donna di picche, se hai meno di quattro altre picche a coprirla, e via anche asso e re di picche. Poi i cuori alti. Restare senza un seme è un vantaggio: più avanti potrai liberarti di quello che vuoi.' },
      { id: 'uscire', title: 'da dove uscire', text: 'All’inizio le prese sono pulite: è il momento di giocare le carte alte dei semi che hanno ancora tutti. Le picche basse costringono chi ha la donna a tirarla fuori.' },
      { id: 'rispondere', title: 'stare sotto', text: 'Metti la carta più alta che non prende. Se giochi per ultimo e in tavola non ci sono punti, prendi pure con la più alta che hai.' },
      { id: 'scartare', title: 'a chi dare i punti', text: 'Senza il seme di uscita puoi buttare quello che vuoi: prima la donna di picche, poi i cuori alti, poi le carte alte che ti farebbero prendere.' },
    ],
  },
  belote: {
    heading: 'Strategia della Belote: esercizi interattivi',
    description: 'Belote: con quali carte prendere la briscola, da dove uscire, quando giocare briscola e che cosa dare al compagno. Esercizi interattivi con la mossa migliore.',
    intro: 'Chi prende la briscola deve fare almeno metà dei punti, se no vanno tutti agli altri. Il fante e il nove di briscola da soli ne valgono 34.',
    themes: [
      { id: 'chiamare', title: 'prendere o passare', text: 'Con il fante di briscola e altre due briscole si prende quasi sempre. Con il nove senza il fante ne servono di più. Ogni asso di un altro seme è quasi una presa. La carta girata viene in mano a te: contala.' },
      { id: 'uscire', title: 'con cosa uscire', text: 'Se la briscola l’avete presa voi, comincia dal fante: porta via due o tre briscole agli altri, e poi i tuoi assi passano. Se l’hanno presa gli altri, esci con i tuoi assi prima che restino senza il seme.' },
      { id: 'briscole', title: 'tagliare e salire', text: 'Quando sei obbligato a giocare briscola e puoi scegliere, usa la più piccola che basta. Il nove si tiene per prendere un asso o un dieci di briscola.' },
      { id: 'rispondere', title: 'rispondere al seme', text: 'Se la presa è del compagno, dagli il dieci. Se è degli altri, metti la carta che vale meno. Il dieci da solo in mano è in pericolo: appena esce l’asso, cade.' },
      { id: 'scartare', title: 'che cosa buttare', text: 'Senza il seme e senza l’obbligo di briscola, regala punti al compagno che sta prendendo, o liberati di un seme corto per poterlo tagliare dopo.' },
    ],
  },
  tarocchino: {
    heading: 'Strategia del Tarocchino bolognese: esercizi interattivi',
    description: 'Tarocchino bolognese: quali carte scartare, come salvare il bégato, quando giocare il matto e come prendere i re. Esercizi interattivi con la mossa migliore.',
    intro: 'I punti veri stanno nelle cricche e nelle sequenze, non nelle singole carte. Cinque carte contano più delle altre: i quattro re e il bégato, perché si possono prendere.',
    themes: [
      { id: 'bury', title: 'che cosa scartare', text: 'Chi dà scarta due carte. Togli un seme intero, così lo tagli subito e puoi prendere il re di quel seme. Fanti, cavalli e assi scartati contano per te nelle cricche.' },
      { id: 'uscire', title: 'con cosa uscire', text: 'Un re gioca bene all’inizio, finché tutti hanno quel seme. Con tanti trionfi alti esci di trionfo: togli agli altri quelli che taglierebbero i tuoi re.' },
      { id: 'briscole', title: 'giocare i trionfi', text: 'Il bégato è il trionfo più basso e vale moltissimo: giocalo quando la presa è già del compagno, o quando parli per ultimo. I mori sono pari tra loro, vince l’ultimo giocato.' },
      { id: 'rispondere', title: 'rispondere al seme', text: 'Se prende il compagno, dagli una figura o un asso. Se prendono gli altri, metti una cartina.' },
      { id: 'scartare', title: 'quando giocare il matto', text: 'Il matto non prende e non si perde. Serve a salvare una carta importante, quando saresti obbligato a darla agli altri.' },
    ],
  },
  'terziglio-bolognese': {
    heading: 'Strategia del Terziglio bolognese: esercizi interattivi',
    description: 'Terziglio bolognese, il tarocchino in tre: quando giocare da soli, che cosa scartare dopo il pozzo e come giocare contro due. Esercizi interattivi.',
    intro: 'Chi gioca da solo deve fare più punti degli altri due messi insieme. Contano le cricche e le sequenze: re, bégato, matto e trionfi alti.',
    themes: [
      { id: 'chiamare', title: 'giocare da soli o passare', text: 'Servono tanti trionfi, almeno due o tre alti, e qualche re. Il matto e il bégato aiutano, perché allungano tutte le sequenze. Di tuo si gioca solo con una mano già forte: il pozzo può finire agli altri.' },
      { id: 'bury', title: 'che cosa scartare', text: 'Libera uno o due semi, così li tagli subito. Tieni i trionfi e i semi dove hai il re. Le carte scartate contano per te: donne, cavalli e fanti lì sono al sicuro.' },
      { id: 'uscire', title: 'con cosa uscire', text: 'Da solo, con tanti trionfi, esci di trionfo: li togli agli altri e poi i tuoi re passano. In due contro uno, esci nel seme che chi è da solo deve tagliare.' },
      { id: 'briscole', title: 'giocare i trionfi', text: 'Il bégato si prende facilmente: giocalo quando sei l’ultimo a parlare e nessuno ha messo un trionfo. I mori sono pari tra loro, vince l’ultimo giocato.' },
      { id: 'rispondere', title: 'rispondere al seme', text: 'Se prende chi gioca con te, dagli una figura. Se prendono gli altri, metti una cartina.' },
    ],
  },
  terziglio: {
    heading: 'Strategia del Terziglio: esercizi interattivi',
    description: 'Terziglio, o calabresella: quando chiamare, che cosa scartare dopo il monte e come giocare da soli contro due. Esercizi interattivi con la mossa migliore.',
    intro: 'Chi chiama ha bisogno di 6 punti su 11, da solo contro due. I due che giocano insieme non si scelgono: conta capire in fretta chi ha cosa.',
    themes: [
      { id: 'chiamare', title: 'chiamare o passare', text: 'Servono un seme lungo con il tre o il due, e qualche asso difeso. Con due tre in mano si può pensare al solo. Se manca una carta sola per avere un seme forte, il chiamo te la porta.' },
      { id: 'bury', title: 'che cosa scartare', text: 'Tieni i semi lunghi e libera quelli corti di carte basse. Il monte va a chi fa l’ultima presa: metterci un asso conviene solo se pensi di farla tu.' },
      { id: 'uscire', title: 'con cosa uscire', text: 'Da soli si esce nel seme lungo, dal tre, per far cadere le carte alte degli altri. In coppia si esce dove chi ha chiamato sembra debole.' },
      { id: 'scartare', title: 'che cosa buttare quando non puoi rispondere', text: 'Se sta prendendo il compagno, dagli un asso o una figura. Se prende chi ha chiamato, butta una carta che non vale niente.' },
    ],
  },
  marafone: {
    heading: 'Strategia del Marafone: esercizi interattivi',
    description: 'Marafone, o beccaccino: quale briscola scegliere, come uscire e che cosa dare al compagno. Esercizi interattivi con la mossa migliore.',
    intro: 'È un tressette con la briscola, scelta da chi è di mano. La maraffa, cioè asso, 2 e 3 di briscola, vale tre punti in più.',
    themes: [
      { id: 'name', title: 'quale briscola scegliere', text: 'Il seme più lungo, meglio se con il 3 o il 2. Con asso, 2 e 3 dello stesso seme la scelta è fatta: è la maraffa.' },
      { id: 'uscire', title: 'da dove uscire', text: 'Con briscole alte puoi toglierle agli avversari e poi incassare gli altri semi. Con poche, tienile per tagliare.' },
      { id: 'rispondere', title: 'prendere o no', text: 'Se la presa è del compagno metti punti; se è degli avversari e non puoi superarla, la carta più bassa.' },
      { id: 'scartare', title: 'tagliare o scartare', text: 'Senza il seme puoi usare una briscola. Vale la pena se in tavola ci sono punti o se vuoi diventare di mano.' },
    ],
  },
  scala40: {
    heading: 'Strategia della Scala 40: esercizi interattivi',
    description: 'Come si vince a Scala 40: che cosa scartare, quando prendere dal pozzo e quando pescare. Esercizi sul tavolo, con la mossa migliore e come continuare.',
    intro: 'Per aprire servono 40 punti, e chi resta con le carte in mano le paga. All’inizio contano le combinazioni, alla fine il peso.',
    themes: [
      { id: 'scarto', title: 'che cosa scartare', text: `Prima le carte isolate, senza vicine dello stesso seme né uguali. Tra due carte inutili va via la più pesante. ${PILE_RISK}` },
      { id: 'raccogliere', title: 'quando prendere dal pozzo', text: 'La carta del pozzo si prende solo se serve subito, e gli altri vedono che cosa cerchi. Conviene quando chiude una combinazione o fa aprire.' },
      { id: 'pescare', title: 'quando pescare', text: 'La carta coperta non racconta niente agli altri e può essere un jolly. Se quella del pozzo ti fa solo comodo, pesca.' },
    ],
  },
  ramino: {
    heading: 'Strategia del Ramino: esercizi interattivi',
    description: 'Come si vince a Ramino: quali carte tenere, che cosa scartare e quando prendere dal pozzo. Esercizi interattivi con la mossa migliore.',
    intro: 'Le mani sono corte: chi tiene carte alte sperando in una combinazione spesso le paga.',
    themes: [
      { id: 'scarto', title: 'che cosa scartare', text: `Le figure isolate vanno via per prime. Due carte vicine dello stesso seme aspettano due carte diverse, una con un buco una sola: tieni le prime. ${PILE_RISK}` },
      { id: 'raccogliere', title: 'quando prendere dal pozzo', text: 'Quando completa un tris o una scala. Per due carte vicine non basta: dici a tutti che cosa ti serve.' },
      { id: 'pescare', title: 'quando pescare', text: 'Se la carta scoperta non chiude niente, quella del mazzo ha più possibilità di aiutarti.' },
    ],
  },
  burraco: {
    heading: 'Strategia del Burraco: esercizi interattivi',
    description: 'Come si vince a Burraco: quando raccogliere gli scarti, che cosa scartare e quando pescare. Esercizi sul tavolo, con la mossa migliore spiegata.',
    intro: 'I punti veri arrivano dai burrachi, puliti se si può. Per farli servono carte, e per chiudere bisogna aver preso il pozzetto.',
    themes: [
      { id: 'raccogliere', title: 'quando raccogliere gli scarti', text: 'Gli scarti si prendono tutti insieme. Se sono tanti portano materiale per le scale, anche quando ti serve una carta sola.' },
      { id: 'scarto', title: 'che cosa scartare', text: 'Non dare agli altri una carta che si attacca ai loro giochi. Le carte uguali a quelle già scartate sono di solito più sicure. Jolly e pinelle non si scartano quasi mai.' },
      { id: 'pescare', title: 'quando pescare', text: 'Pochi scarti senza carte utili non valgono la mano che si riempie, soprattutto vicino al pozzetto o alla chiusura.' },
    ],
  },
  canasta: {
    heading: 'Strategia della Canasta: esercizi interattivi',
    description: 'Canasta: quando prendere il pozzo, che cosa scartare e come difendersi. Esercizi interattivi con la mossa migliore.',
    intro: 'Il pozzo decide le partite: chi lo prende quando è alto ha le carte per due o tre canaste.',
    themes: [
      { id: 'scarto', title: 'che cosa scartare', text: 'Quando il pozzo cresce conta soprattutto non regalarlo: scarta valori già passati, o un 3 nero, che per un turno lo blocca.' },
      { id: 'raccogliere', title: 'quando prendere il pozzo', text: 'Quasi sempre, se si può e se è alto. Con poche carte in mano e la chiusura vicina, invece, può rallentarti.' },
      { id: 'pescare', title: 'quando pescare', text: 'Con un pozzo di due o tre carte senza valore si pesca e si tiene la coppia per dopo.' },
    ],
  },
  pinnacola: {
    heading: 'Strategia del Pinnacola: esercizi interattivi',
    description: 'Pinnacola: quante carte prendere dagli scarti, che cosa scartare e quando pescare. Esercizi interattivi con la mossa migliore.',
    intro: 'Gli scarti restano tutti in vista, e si può prendere una carta anche dal fondo: insieme, però, vengono tutte quelle sopra.',
    themes: [
      { id: 'raccogliere', title: 'da dove prendere', text: 'Carte in più vogliono dire più giochi da calare, ma quelle che restano in mano alla fine si pagano. Presto si prende molto, tardi poco.' },
      { id: 'scarto', title: 'che cosa scartare', text: 'Lo scarto resta lì per tutti e per tutta la mano. Meglio una carta che non si lega né ai giochi in tavola né alle altre già scartate.' },
      { id: 'pescare', title: 'quando pescare', text: 'Se dagli scarti non viene niente che si cali subito, il mazzo è la scelta normale.' },
    ],
  },
  pinella: {
    heading: 'Strategia della Pinella: esercizi interattivi',
    description: 'Pinella: quando prendere dagli scarti, che cosa scartare e come usare le pinelle. Esercizi interattivi con la mossa migliore.',
    intro: 'I 2 neri valgono qualsiasi carta, e con i jolly fanno otto matte: una combinazione con un buco è già quasi fatta.',
    themes: [
      { id: 'raccogliere', title: 'da dove prendere', text: 'Prendere più carte aiuta a fare giochi lunghi. Verso la fine della mano, invece, ogni carta in più è un rischio.' },
      { id: 'scarto', title: 'che cosa scartare', text: 'Una pinella non si scarta. Vanno via le carte sole, prima le più pesanti.' },
      { id: 'pescare', title: 'quando pescare', text: 'La carta coperta può essere una pinella. Se gli scarti non danno un gioco subito, si pesca.' },
    ],
  },
  machiavelli: {
    heading: 'Strategia del Machiavelli: esercizi interattivi',
    description: 'Machiavelli: trovare le carte che si possono calare spostando i giochi in tavola. Esercizi interattivi, con la soluzione.',
    intro: 'In tavola si può smontare e rifare tutto, basta che alla fine ogni gruppo sia valido. Chi vede più spostamenti cala prima.',
    themes: [
      { id: 'calare', title: 'trova la mossa', text: 'In questa posizione almeno una carta della tua mano si può calare spostando i giochi in tavola. Prendi la quarta carta dai gruppi da quattro, stacca le punte dalle scale lunghe, spezza una scala da sei in due.' },
    ],
  },
  'ramino-pokerato': {
    heading: 'Strategia del Ramino pokerato: esercizi interattivi',
    description: 'Ramino pokerato: quando stare, quando passare e che cosa scartare. Esercizi interattivi con la mossa migliore.',
    intro: 'Prima si punta e poi si gioca: metà del risultato è decidere con quali carte entrare.',
    themes: [
      { id: 'puntare', title: 'stare o passare', text: 'Un jolly, o due combinazioni già fatte o quasi, bastano per stare. Con dieci carte slegate passare costa solo le 5 fiches iniziali.' },
      { id: 'scarto', title: 'che cosa scartare', text: `Le carte sole e pesanti per prime. ${PILE_RISK}` },
      { id: 'pescare', title: 'quando pescare', text: 'Se la carta scoperta non chiude un gioco, meglio il mazzo.' },
    ],
  },
  stoppa: {
    heading: 'Strategia della Stoppa: esercizi interattivi',
    description: 'Stoppa: quando puntare, quando passare e con quale carta aprire. Esercizi interattivi con la mossa migliore.',
    intro: 'A ogni mano ci sono quattro piatti piccoli, il piatto grosso e la stoppata. Non serve provarci sempre: conta scegliere quali.',
    themes: [
      { id: 'puntare', title: 'stare, rilanciare o passare', text: 'Contro molti avversari serve una mano migliore che contro uno solo. Se non resteresti davanti a un rilancio, spesso conviene passare subito.' },
      { id: 'open', title: 'con quale carta aprire', text: 'Le carte si giocano in ordine di valore: aprire dove hai una sequenza ti fa liberare di più carte di fila.' },
    ],
  },
  telesina: {
    heading: 'Strategia della Telesina: esercizi interattivi',
    description: 'Telesina: quando puntare, quando dire parola e quando lasciare guardando le carte scoperte degli altri. Esercizi interattivi con la mossa migliore.',
    intro: 'Si vedono quattro carte su cinque di ognuno. Prima di puntare guarda se quello che ti serve è già in tavola davanti a un altro.',
    themes: [
      { id: 'parola', title: 'puntare o dire parola', text: 'Se batti già quello che gli altri mostrano, punta: aspettare regala una carta a chi è dietro. Se ti manca ancora qualcosa, dire parola non costa niente.' },
      { id: 'puntare', title: 'vedere, rilanciare o lasciare', text: 'Confronta quello che paghi con quello che c’è nel piatto. Se la tua mano intera non batte nemmeno le carte scoperte dell’altro, e non può migliorare, lascia.' },
    ],
  },
  bestia: {
    heading: 'Strategia della Bestia: esercizi interattivi',
    description: 'Bestia: quando entrare, quando cambiare le carte e come giocare le prese. Esercizi interattivi con la mossa migliore.',
    intro: 'Chi entra e non fa prese paga quanto c’è nel piatto. Passare non costa niente, entrare male costa molto.',
    themes: [
      { id: 'entrare', title: 'entrare o passare', text: 'Basta una presa quasi sicura: una briscola alta, oppure due medie. Un asso di un altro seme può essere tagliato. Più il piatto è alto e più pesa sia vincere sia andare in bestia.' },
      { id: 'change', title: 'quando cambiare le carte', text: 'Chi è passato può prendere tre carte nuove, ma poi deve giocare. Vale la pena quando il piatto è alto e sono entrati in pochi.' },
      { id: 'uscire', title: 'con cosa uscire', text: 'Una briscola alta giocata subito toglie agli altri quelle che ti farebbero perdere la presa dopo.' },
    ],
  },
  dubito: {
    heading: 'Strategia di Dubito: esercizi interattivi',
    description: 'Dubito: quando dubitare, quando fidarsi e quante carte calare. Esercizi interattivi con la mossa migliore.',
    intro: 'Di ogni valore esistono quattro carte. Se ne hai tre in mano e l’altro dice di calarne due, i conti non tornano.',
    themes: [
      { id: 'dubitare', title: 'quando dubitare', text: 'Quando hai in mano molte carte di quel valore, quando l’altro è alla fine, o quando il mucchio è basso e sbagliare costa poco.' },
      { id: 'fidarsi', title: 'quando fidarsi', text: 'Con un mucchio alto un dubbio sbagliato ti riempie la mano. Se hai carte vere da calare, cala e lascia il rischio agli altri.' },
      { id: 'calare', title: 'quante carte calare', text: 'Se hai il valore richiesto, calale tutte insieme. Se non ce l’hai devi mentire: una carta sola è la bugia più credibile.' },
    ],
  },
  trentuno: {
    heading: 'Strategia del Trentuno: esercizi interattivi',
    description: 'Trentuno, o petrangola: quando bussare, quali carte cambiare con il monte e che cosa fare dopo che qualcuno ha bussato. Esercizi interattivi.',
    intro: 'Non serve la mano migliore, basta non avere la peggiore. Con 25 o 26 punti di un seme, all’inizio di una mano, di solito bastano già.',
    themes: [
      { id: 'monte', title: 'tenere le carte o prendere il monte', text: 'Chi dà le carte sceglie fra due mani. Contano le carte dello stesso seme: due figure uguali di seme valgono più di tre carte alte sparse. Quelle che lasci sul monte le vedono tutti.' },
      { id: 'bussare', title: 'quando bussare', text: 'Bussare presto lascia agli altri un solo cambio per rimettersi in sesto. Aspettare una mano più bella dà tempo anche a loro.' },
      { id: 'cambiare', title: 'quali carte cambiare', text: 'Scegli un seme e resta su quello. Guarda anche che cosa lasci: un asso scoperto fa comodo a chi gioca dopo di te.' },
      { id: 'ultimo', title: 'dopo la bussata', text: 'Hai un turno solo. Prendi il cambio che vale di più subito, senza pensare alla mano dopo. Se le tue carte bastano, stai.' },
    ],
  },
  cucu: {
    heading: 'Strategia del Cucù: quando scambiare la carta',
    description: 'Cucù, o asino che vola: quando tenere la carta e quando scambiarla con il vicino. Esercizi interattivi con la mossa migliore.',
    intro: 'Perde una vita chi resta con la carta più bassa. Non serve averla alta: basta che qualcun altro l’abbia più bassa.',
    themes: [
      { id: 'hold', title: 'quando tenere', text: 'Con molti giocatori anche una carta media si salva spesso. Se chi gioca prima di te ha appena scambiato, sai che carta ha adesso: quando è più bassa della tua, tieni.' },
      { id: 'trade', title: 'quando scambiare', text: 'Con asso, 2 o 3 si scambia quasi sempre. In due la soglia sale, perché basta stare sotto a una carta sola.' },
    ],
  },
  'sette-e-mezzo': {
    heading: 'Strategia del Sette e mezzo: quando chiedere carta',
    description: 'Sette e mezzo: quando chiedere carta e quando stare. Esercizi interattivi con la mossa migliore.',
    intro: 'Dodici carte su quaranta sono figure e valgono mezzo punto: chiedere carta è meno rischioso di quanto sembra.',
    themes: [
      { id: 'carta', title: 'carta o sto', text: 'Fino a 4 si chiede. Da 6 in su si sta. In mezzo guarda le carte già uscite: se sono passate poche figure, ce ne sono ancora nel mazzo.' },
    ],
  },
  'la-fiera': {
    heading: 'Strategia della Fiera: esercizi interattivi',
    description: 'La Fiera: quando rilanciare all’asta, quando fermarsi e quando vendere una carta. Esercizi interattivi con la mossa migliore.',
    intro: 'Ogni carta all’asta è un biglietto della lotteria. Vale quanto i premi ancora in gioco divisi per le carte rimaste.',
    themes: [
      { id: 'puntare', title: 'rilanciare o lasciare', text: 'Fai il conto prima: se il prezzo passa quello che la carta può rendere in media, lasciala agli altri.' },
      { id: 'offer', title: 'quando vendere', text: 'Vendere rende quando gli altri hanno ancora molte fiches. Tenere tutte le carte vuol dire giocarsi tutto sull’ultima estrazione.' },
    ],
  },
};
