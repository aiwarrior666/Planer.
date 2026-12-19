// Drei Fassungen für „Gewähltes deutlicher“ (nur für die Tafel; !important, damit sie über den Ausnahmen der App liegen)
module.exports = hell => {
  const N = '.chip[aria-pressed="false"]', J = '.chip[aria-pressed="true"]';
  return {
    // A: nur das Gewählte hat eine Kapsel (Ring wie heute), alles andere ist leise Schrift
    A: N + '{background:none!important;box-shadow:none!important;color:var(--muted)!important}',
    // B: gewählt ist heller (Fläche Stufe 3 + Ring), nicht gewählt leise (Fläche bleibt, Schrift grau)
    B: N + '{background:var(--surface)!important;box-shadow:var(--rand-s)!important;color:var(--muted)!important}' +
       '.card ' + N + '{background:var(--surface)!important}' +
       J + '{background:' + (hell ? 'var(--sel)' : 'rgba(255,255,255,.2)') + '!important}',
    // C: gewählt trägt die Hausfarbe (weiches Blau + Ring), nicht gewählt leise
    C: N + '{background:var(--surface)!important;box-shadow:var(--rand-s)!important;color:var(--muted)!important}' +
       J + '{background:color-mix(in srgb,var(--accent) ' + (hell ? 16 : 30) + '%,transparent)!important;color:' + (hell ? 'var(--at)' : '#fff') + '!important}'
  };
};
