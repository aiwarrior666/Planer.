import SwiftUI

/// Was die Web-App der Hülle nach jedem Speichern schickt und das Widget zeigt.
struct Stand: Codable {
    /// Die Web-App schickt weiter acht Tage (heute und sieben weitere). Gelesen wird nur noch das Datum:
    /// Routinen und Aufgaben, die hier standen (rn, rd, an, auf), gibt es in der App nicht mehr.
    struct Tag: Codable {
        var d: String       // Datum YYYY-MM-DD
    }
    struct Notiz: Codable {
        var id: String      // Kennung in der Web-App; „neu-…“, solange die Notiz erst vorgemerkt ist
        var x: String       // erste Zeile
        var d: String?      // Deadline als Tag (ab 3.2, v237 der Web-App); fehlt ohne
        var k: String?      // gehört zu „uni“ oder „prom“ (ab 3.3, v238); zählt dann nicht bei den To-dos
    }
    struct Konto: Codable {
        var id: String      // Kennung in der Web-App
        var n: String       // Name
    }
    /// Ein Kalender zur Wahl in der Schnelleingabe „Termin“ (ab 1.6, v147 der Web-App)
    struct Kal: Codable {
        var id: String      // Kennung im Kalender von Apple
        var n: String       // Name
        var f: String?      // Farbe #RRGGBB
    }
    /// Eine Zahl für das Widget „Überblick“ (ab v106 der Web-App, höchstens vier, in dieser Reihenfolge)
    struct Zahl: Codable {
        var b: String       // Bereich: training, gewicht, cardio, haushalt (bestimmt die Farbe)
        var t: String       // Titel, z. B. „Gewicht“
        var w: String       // Wert, z. B. „91,7 kg“
        var s: String       // Zeile darunter, z. B. „+0,5 kg pro Woche“
    }
    /// Eine Pflicht des Tages (ab 3.1, v236 der Web-App): Name, Art ('' abhaken, 'todo' Notizen, 'sport' Gym oder Lauf), Wochentage als Bits (Mo 1 … So 64),
    /// Wert am Tag des Stands (0 bis 1; fehlt, wenn sie an dem Tag nicht gilt), bei To-dos dazu erledigt (n) von (g)
    struct Pflicht: Codable {
        var id: String
        var t: String
        var a: String
        var w: Int
        var v: Double?
        var n: Int?
        var g: Int?
        /// ab 3.8 (v242): p Prio des Bereichs (1 Uni, 2 Sport und Promotion, 3 Rest; Gewicht 3, 2, 1), c Farbe des Bereichs (uni, prom, sport, todo, eig)
        var p: Int?
        var c: String?
    }
    /// Pflichten mit Tag des Stands (d) und dem Schnitt (w)
    struct Pflichten: Codable {
        var d: String
        var w: Double
        var l: [Pflicht]
    }
    var tage: [Tag]
    var notizen: [String]   // nur Text, für die Fassung 0.2
    var nz: [Notiz]?        // die ersten zehn Notizen mit Kennung (seit v133 die älteste zuerst)
    var fristen: [String]?  // Deadlines aller offenen Notizen (ab 3.2, v237): fällig ist, was heute oder früher ist
    var nn: Int?            // Zahl aller Notizen (ab 2.0, v160): für den Kreis auf dem Sperrbildschirm
    // Für die Schnelleingabe (ab v65 der Web-App; fehlt in einer älteren stand.json, deshalb wahlfrei)
    var konten: [Konto]?    // alle Konten, nach Name sortiert
    var konto: String?      // Kennung des Kontos, das die Web-App vorbelegen würde; leer = keines
    // Für die Nachfrage nach der Kategorie beim Bezahlen (ab v82 der Web-App, wahlfrei)
    var kats: [Konto]?      // alle Kategorien mit Kennung und Name, die meistbenutzten zuerst
    var haendler: [String]? // Händler (klein geschrieben), die schon einsortiert sind: Bei ihnen wird nicht gefragt
    var zahlen: [Zahl]?     // für das Widget „Überblick“ (ab 1.2)
    var muster: [String]?   // Wörter für Händler, die die Web-App selbst einsortiert (ab 1.4, v131): Bei ihnen fragt „Ausgabe eintragen“ nicht nach der Kategorie
    // Für die Schnelleingabe „Termin“ (ab 1.6, v147 der Web-App, wahlfrei): die Kalender, die er in der App zum Eintragen anbietet, der vorbelegte
    // und die zuletzt gewählten Erinnerungen in Minuten vor dem Beginn (mit Uhrzeit und ganztägig; fehlt die Angabe: keine)
    var kals: [Kal]?
    var kal: String?
    var erZ: Double?
    var erG: Double?
    // Kalender, die er in Track. ausgeschaltet hat (ab 1.7, v148): Ihre Termine zeigt auch das große Widget nicht
    var kalNein: [String]?
    // Pflichten des Tages (ab 3.1, v236): Linie im großen Widget und Widget „Pflichten“
    var pf: Pflichten?
    // Grund der Home-Widgets (ab 4.0, v266): „g“ Graphit wie bis 3.9, sonst Schwarz mit feiner Linie ringsum (fehlt = Schwarz)
    var wg: String?

    static var beispiel: Stand {
        let texte = ["Idee für Kapitel 3", "Milch und Brot", "Rückruf Prof. Weber", "Trainingsplan anpassen", "Geschenk für Mama", "Laufschuhe ansehen", "Folien für Dienstag", "Steuer: Belege suchen", "Fahrrad zur Werkstatt", "Buch zurückgeben"]
        var stand = Stand(tage: [Tag(d: Ablage.tag(Date()))], notizen: Array(texte.prefix(4)),
                     nz: texte.enumerated().map { Notiz(id: "b\($0.offset)", x: $0.element) },
                     zahlen: [Zahl(b: "training", t: "Gym", w: "Torso B", s: "heute dran"), Zahl(b: "gewicht", t: "Gewicht", w: "91,7 kg", s: "+0,5 kg pro Woche"),
                              Zahl(b: "cardio", t: "Laufen", w: "12,4 km", s: "3 Läufe im November"), Zahl(b: "haushalt", t: "Vermögen", w: "8.420 €", s: "+310 € im November")])
        stand.pf = Ablage.mitSchnitt(Pflichten(d: Ablage.tag(Date()), w: 0, l: [Pflicht(id: "uni", t: "Uni", a: "uni", w: 127, v: 0.75, n: 3, g: 4, p: 1, c: "uni"), Pflicht(id: "sport", t: "Sport", a: "sport", w: 127, v: 1, p: 2, c: "sport"),
                                                                 Pflicht(id: "prom", t: "Promotion", a: "", w: 127, v: 0, p: 2, c: "prom"), Pflicht(id: "todo", t: "To-dos", a: "todo", w: 127, v: 0.4, n: 2, g: 5, p: 3, c: "todo")]))
        return stand
    }
}

/// Gemeinsamer Ordner von App und Widget (App-Gruppe)
enum Ablage {
    /// AltStore hängt beim Signieren die Team-Kennung an den Namen der Gruppe und schreibt den echten Namen als ALTAppGroups in die Info.plist
    /// Ab 2.0 steht der Name auch als TrackGruppe in der Info.plist: Bei der Installation über Xcode (ios/mac.sh) trägt er die Team-Kennung
    static var gruppe: String {
        if let alt = (Bundle.main.object(forInfoDictionaryKey: "ALTAppGroups") as? [String])?.first { return alt }
        if let eigen = Bundle.main.object(forInfoDictionaryKey: "TrackGruppe") as? String, eigen.hasPrefix("group."), !eigen.contains("$") { return eigen }
        return "group.de.trackapp.planer"
    }
    static var ordner: URL? { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: gruppe) }
    static var datei: URL? { ordner?.appendingPathComponent("stand.json") }
    private static var eingangDatei: URL? { ordner?.appendingPathComponent("eingang.json") }

    // Kontrollzentrum (ab 2.0): Was die Aktion SchnellOeffnen öffnen soll, bis die App vorn ist und es abholt
    static let oeffnenDa = Notification.Name("track.oeffnen")
    private static var einstellungen: UserDefaults? { UserDefaults(suiteName: gruppe) }
    static func oeffnenMerken(_ was: String) {
        einstellungen?.set(was, forKey: "oeffnen")
        einstellungen?.set(Date().timeIntervalSince1970, forKey: "oeffnenZeit")
    }
    /// Holt den Wunsch ab (nur einmal und nur, wenn er höchstens eine Minute alt ist: Sonst ginge die Schnelleingabe beim nächsten normalen Öffnen auf)
    static func oeffnenHolen() -> String? {
        guard let d = einstellungen, let was = d.string(forKey: "oeffnen") else { return nil }
        let alt = Date().timeIntervalSince1970 - d.double(forKey: "oeffnenZeit")
        d.removeObject(forKey: "oeffnen")
        return alt < 60 ? was : nil
    }

    static func lesen() -> Stand? {
        guard let ort = datei, let daten = try? Data(contentsOf: ort) else { return nil }
        return try? JSONDecoder().decode(Stand.self, from: daten)
    }

    /// Speichert den Stand. true nur, wenn er lesbar ist und sich geändert hat (dann wird das Widget neu gezeichnet).
    static func schreiben(_ daten: Data) -> Bool {
        guard let ort = datei, (try? JSONDecoder().decode(Stand.self, from: daten)) != nil, (try? Data(contentsOf: ort)) != daten else { return false }
        return (try? daten.write(to: ort, options: .atomic)) != nil
    }

    /// Passt ein Wort der Web-App (KAT_MUSTER) auf den Namen eines Händlers? Dieselbe Regel wie dort (wortIn): am Anfang eines Worts,
    /// bis drei Zeichen nur als ganzes Wort, mit * davor überall. Beide klein geschrieben.
    static func passt(_ name: String, _ wort: String) -> Bool {
        if wort.hasPrefix("*") { return name.contains(wort.dropFirst()) }
        guard !wort.isEmpty else { return false }
        var ab = name.startIndex
        while ab < name.endIndex, let fund = name.range(of: wort, options: [], range: ab..<name.endIndex) {
            let davor: Character? = fund.lowerBound == name.startIndex ? nil : name[name.index(before: fund.lowerBound)]
            let danach: Character? = fund.upperBound == name.endIndex ? nil : name[fund.upperBound]
            let anfang = davor.map { !($0.isLetter || $0.isNumber) } ?? true
            let ende = wort.count > 3 || (danach.map { !($0.isLetter || $0.isNumber) } ?? true)
            if anfang && ende { return true }
            ab = name.index(after: fund.lowerBound)
        }
        return false
    }

    static func tag(_ datum: Date) -> String {
        let t = Calendar.current.dateComponents([.year, .month, .day], from: datum)
        return String(format: "%04d-%02d-%02d", t.year ?? 0, t.month ?? 0, t.day ?? 0)
    }

    static func datum(_ tag: String) -> Date? {
        let z = tag.split(separator: "-").compactMap { Int($0) }
        guard z.count == 3 else { return nil }
        return Calendar.current.date(from: DateComponents(year: z[0], month: z[1], day: z[2]))
    }

    // Eingang: Was außerhalb der App eingetragen wird (Widget, Kurzbefehle), kann nicht direkt in den Speicher der Web-App.
    // Es wird hier vorgemerkt; die App übergibt es der Web-App, sobald sie das nächste Mal offen ist. Das Widget zeigt die Änderung sofort.

    static func eingang() -> [[String: Any]] {
        guard let ort = eingangDatei, let daten = try? Data(contentsOf: ort) else { return [] }
        return ((try? JSONSerialization.jsonObject(with: daten)) as? [[String: Any]]) ?? []
    }

    /// Lesen, ändern, schreiben in einem Zug: Widget, Kurzbefehle und App laufen als eigene Prozesse und merken gleichzeitig vor.
    /// Ohne Abstimmung (NSFileCoordinator) konnte ein Auftrag verloren gehen, wenn zwei zugleich lasen und schrieben (Audit 3.12.).
    private static func eingangAendern(_ aendern: ([[String: Any]]) -> [[String: Any]]?) {
        guard let ort = eingangDatei else { return }
        var fehler: NSError?
        NSFileCoordinator().coordinate(writingItemAt: ort, options: .forMerging, error: &fehler) { url in
            let alt = (try? Data(contentsOf: url)).flatMap { (try? JSONSerialization.jsonObject(with: $0)) as? [[String: Any]] } ?? []
            guard let liste = aendern(alt), JSONSerialization.isValidJSONObject(liste), let daten = try? JSONSerialization.data(withJSONObject: liste) else { return }
            try? daten.write(to: url, options: .atomic)
        }
    }

    /// Merkt etwas vor (art: notiz, notizWeg, ausgabe, kat, lauf) und liefert die Kennung des Auftrags
    @discardableResult static func vormerken(_ auftrag: [String: Any]) -> String {
        var neu = auftrag
        let id = UUID().uuidString
        neu["id"] = id
        neu["t"] = Date().timeIntervalSince1970 * 1000
        eingangAendern { $0 + [neu] }
        return id
    }

    /// Streicht Aufträge, die die Web-App übernommen hat
    static func erledigt(_ ids: [String]) {
        eingangAendern { liste in
            let rest = liste.filter { !ids.contains($0["id"] as? String ?? "") }
            return rest.count != liste.count ? rest : nil
        }
    }

    private static func standAendern(_ aendern: (inout Stand) -> Void) {
        guard let ort = datei, var stand = lesen() else { return }
        aendern(&stand)
        if let daten = try? JSONEncoder().encode(stand) { try? daten.write(to: ort, options: .atomic) }
    }

    static func notizDazu(_ text: String) {
        let id = vormerken(["art": "notiz", "x": text])
        let zeile = String((text.split(whereSeparator: \.isNewline).first ?? "").prefix(80))
        // Ab 1.5 unten anfügen: In der App steht die älteste Notiz oben, neue kommen unten dazu (v133)
        standAendern { $0.nz = ($0.nz ?? []) + [Stand.Notiz(id: "neu-" + id, x: zeile)] }
    }

    /// Kalender in der Schnelleingabe gewählt: Beim nächsten Mal ist er vorbelegt, auch bevor die App den Auftrag übernommen hat
    static func kalGewaehlt(_ id: String) { standAendern { $0.kal = id } }

    /// Abhaken im Widget. Eine Notiz, die selbst erst vorgemerkt ist, wird einfach wieder gestrichen.
    /// Ab 3.1 zählt eine abgehakte Notiz gleich bei den To-dos der Pflichten mit (die App rechnet beim nächsten Öffnen genau nach); ab 3.2 nur eine fällige (Deadline heute oder früher).
    static func notizWeg(_ id: String) {
        if id.hasPrefix("neu-") { erledigt([String(id.dropFirst(4))]) } else { vormerken(["art": "notizWeg", "nid": id]) }
        standAendern { s in
            let notiz = s.nz?.first(where: { $0.id == id })
            let beiPflicht = notiz?.k.map { k in s.pf?.l.contains { $0.id == k || $0.a == k } ?? false } ?? false
            let frist = beiPflicht ? nil : notiz?.d   // Notiz von Uni oder Promotion (ab 3.3) zählt nicht bei den To-dos
            s.nz = (s.nz ?? []).filter { $0.id != id }
            if let f = frist, var l = s.fristen, let j = l.firstIndex(of: f) { l.remove(at: j); s.fristen = l }
            let heute = tag(Date())
            guard !id.hasPrefix("neu-"), s.fristen == nil || (frist.map { $0 <= heute } ?? false),
                  var pf = heutig(s, Date()), let i = pf.l.firstIndex(where: { $0.a == "todo" }), let g = pf.l[i].g, g > 0 else { return }
            let n = min(g, (pf.l[i].n ?? 0) + 1)
            pf.l[i].n = n; pf.l[i].v = Double(n) / Double(g)
            s.pf = mitSchnitt(pf)
        }
    }

    // Pflichten des Tages (ab 3.1, v236 der Web-App)

    /// Wochentag als Bit wie in der Web-App: Montag 1, Dienstag 2 … Sonntag 64
    static func wochenBit(_ datum: Date) -> Int { 1 << ((Calendar.current.component(.weekday, from: datum) + 5) % 7) }

    /// Die Pflichten für den Tag von jetzt. Ist der Stand von einem früheren Tag (nach Mitternacht, bevor die App offen war), gelten die Pflichten dieses Wochentags,
    /// alle noch leer; To-dos nur, wenn Notizen fällig sind (ab 3.2 aus fristen, vorher alle offenen aus nn). Ohne Pflichten im Stand: nil.
    static func heutig(_ s: Stand, _ jetzt: Date) -> Stand.Pflichten? {
        guard let pf = s.pf else { return nil }
        let heute = tag(jetzt)
        if pf.d == heute { return pf }
        let bit = wochenBit(jetzt), offen = s.fristen.map { $0.filter { $0 <= heute }.count } ?? s.nn ?? s.nz?.count ?? 0
        let l = pf.l.map { x -> Stand.Pflicht in
            var y = x
            let gilt = x.w & bit != 0 && !(x.a == "todo" && offen == 0)
            y.v = gilt ? 0 : nil; y.n = x.a == "todo" && gilt ? 0 : nil; y.g = x.a == "todo" && gilt ? offen : nil
            if x.a == "uni" || x.a == "prom" { y.a = "" }   // ab 3.3: ohne den Plan von heute von Hand, bis die App offen war
            return y
        }
        return mitSchnitt(Stand.Pflichten(d: heute, w: 0, l: l))
    }

    /// Schnitt neu, gewichtet nach Prio wie in der App (ab 3.8, v242: Prio 1 dreifach, 2 doppelt, 3 einfach; ohne p, also vor v242, zählt jede gleich)
    static func gewicht(_ x: Stand.Pflicht) -> Double { x.p.map { Double(4 - min(3, max(1, $0))) } ?? 1 }
    static func mitSchnitt(_ pf: Stand.Pflichten) -> Stand.Pflichten {
        var neu = pf
        let gilt = pf.l.filter { $0.v != nil }, summe = gilt.reduce(0) { $0 + gewicht($1) }
        neu.w = summe > 0 ? gilt.reduce(0) { $0 + ($1.v ?? 0) * gewicht($1) } / summe : 0
        return neu
    }

    /// Abhaken oder zurücknehmen im Widget „Pflichten“: gleich im Stand (das Widget stimmt sofort), für die App im Eingang. Nur Pflichten zum Abhaken; To-dos und Sport zählen von selbst.
    static func pflichtUm(_ id: String) {
        var auftrag: [String: Any]? = nil
        standAendern { s in
            guard var pf = heutig(s, Date()), let i = pf.l.firstIndex(where: { $0.id == id }), pf.l[i].a.isEmpty, let v = pf.l[i].v else { return }
            let an = v < 1
            pf.l[i].v = an ? 1 : 0
            s.pf = mitSchnitt(pf)
            auftrag = ["art": "pflicht", "pid": id, "d": pf.d, "an": an]
        }
        if let a = auftrag { vormerken(a) }
    }
}
