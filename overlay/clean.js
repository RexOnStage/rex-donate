// Texte von Spendern putzen. Genutzt von tts-server.mjs (was vorgelesen wird) und alerts.html (was angezeigt wird).
// Klammern [..] (..) fliegen mitsamt Inhalt raus: Suno setzt sie als Regie um ([fluestert], (lacht)), getestet, war uns zu schwach.
// Selbsttest: node clean.test.mjs
globalThis.TextClean = (() => {
  // Gesperrte Woerter: klein schreiben, ohne Leerzeichen. Treffer auch mitten im Wort ("Drecks..." + Wort).
  // Nur wirklich Schlimmes rein (Beleidigungen unter der Guertellinie, Hetze, Gewalt), sonst trifft es harmlose Woerter mit.
  const BLOCK = [
    "hurensohn", "fotze", "wichser", "missgeburt", "spast", "schwuchtel", "transe", "kanake", "neger", "nigger", "nigga",
    "zigeuner", "judensau", "hitler", "nazi", "kinderficker", "vergewaltig", "nutte", "schlampe",
    "faggot", "cunt", "whore", "wixer", "wixxer", "wixa",
  ];
  // Ganze Wendungen (vor dem Wortvergleich): reine Woerter waeren zu grob ("fick" steckt in vielem)
  const PHRASES = [/\bfick\s*(?:dich|di|dir|euch|deine?[nmr]?)\b/gi, /\bgeh\s+(?:sterben|krepieren|verrecken)\b/gi,
    /\b(?:kill|t[oö]te?|bring)\s+dich(?:\s+um)?\b/gi, /\bh[aä]ng\s+dich\s+auf\b/gi];
  // Nur als ganzes Wort, sonst trifft es Huskys, Whiskys, Retardtabletten
  const EXACT = ["kys", "retard", "retarded", "retards"];
  const OK = ["spastik", "spastisch"];   // medizinisch, nicht beleidigend
  // Fuer den Vergleich: Kleinbuchstaben, Leetspeak zurueck (n1gg3r), Umlaute vereinheitlicht, Satzzeichen weg
  const norm = s => s.toLowerCase().replace(/[0ø]/g, "o").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/[4@]/g, "a")
    .replace(/[5$]/g, "s").replace(/7/g, "t").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z*]/g, "");
  // "*" darf jeden Buchstaben ersetzen: H*rensohn
  const RX = BLOCK.map(b => new RegExp(b.split("").map(c => `[${c}*]`).join("")));
  const hit = n => n && !OK.some(o => n.startsWith(o)) && (EXACT.includes(n) || RX.some(r => r.test(n)));
  // Zerlegte Woerter (W i c h s e r, Hure n sohn): kurze Nachbar-Stuecke zusammensetzen. Nur wenn ein Stueck <= 3 Zeichen hat,
  // sonst trifft es Wortgrenzen ("Kanne Gerd" -> "neger")
  function censor(s, mask) {
    const t = PHRASES.reduce((x, r) => x.replace(r, " \u0000 "), s || "").split(/\s+/).filter(Boolean);
    const out = t.map(w => w === "\u0000" || hit(norm(w)));
    for (let i = 0; i < t.length; i++) for (let j = i + 1; j < Math.min(t.length, i + 12); j++) {
      const win = t.slice(i, j + 1);
      if (!win.some(w => norm(w).length <= 3) || !hit(norm(win.join("")))) continue;
      if (hit(norm(win.slice(1).join(""))) || hit(norm(win.slice(0, -1).join("")))) continue;   // nur kleinstes Fenster
      for (let k = i; k <= j; k++) out[k] = true;
      break;
    }
    return t.map((w, i) => out[i] ? mask : w).filter(Boolean).join(" ");
  }
  const bad = s => censor(s, "\u0000").includes("\u0000");

  const noLinks = s => s.replace(/\b(?:https?:\/\/|www\.)\S+/gi, "").replace(/\S+\.(?:com|de|net|org|tv|gg|ly|io)\b\S*/gi, "");

  // Fuer die Stimme: Klammern samt Inhalt, Links, Emojis, Zeichensalat raus, Wiederholungen ("aaaaaa", "!!!!!!") auf 3 kuerzen
  function speech(s) {
    s = censor(s, "")
      .replace(/(?<!\S)(?:[:;=8xX][-'^]?[()[\]{}<>DPpOo|\\/*3]+|[()[\]{}<>]+[-'^]?[:;=8])(?!\S)|<3+/g, " ")   // Smileys :( ;) <3 vor den Klammern raus, sonst fressen sie Text
      .replace(/\[[^\]]*\]|\([^)]*\)|\{[^}]*\}|<[^>]*>/g, " ");
    s = noLinks(s)
      .replace(/[^\p{L}\p{N}\s.,!?;:'"„“‚‘\-–€%&+/]/gu, "")   // erlaubt: Buchstaben, Ziffern, Satzzeichen
      .replace(/(.)\1{3,}/gu, "$1$1$1");
    return s.replace(/\s+/g, " ").trim();
  }
  // Fuer den Alert: gesperrte Woerter und Links ganz weg, Emojis/Klammern bleiben
  const display = s => noLinks(censor(s, "")).replace(/\s+/g, " ").trim();
  return { speech, display, bad };
})();
