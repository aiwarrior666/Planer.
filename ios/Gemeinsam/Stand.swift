import Foundation

/// Was die Web-App der Hülle nach jedem Speichern schickt und die Widgets zeigen (hStand in index.html). Alles wahlfrei: Ein fehlendes Feld macht den Stand nie unlesbar.
struct Stand: Codable {
    struct Notiz: Codable, Hashable {
        var id: String      // Kennung in der Web-App; „neu-…“, solange die Notiz erst vorgemerkt ist
        var x: String       // erste Zeile
        var d: String?      // Deadline als Tag JJJJ-MM-TT
        var k: String?      // gehört zu „uni“ oder „prom“
    }
    /// Ein Kalender zur Wahl in der Schnelleingabe „Termin“
    struct Kal: Codable, Hashable {
        var id: String      // Kennung im Kalender von Apple
        var n: String       // Name
        var f: String?      // Farbe #RRGGBB
    }
    var tag: String?        // Tag des Stands
    var nz: [Notiz]?        // die ersten zwölf Notizen in der Reihenfolge der App
    var nn: Int?            // Zahl aller Notizen
    var kals: [Kal]?        // Kalender, die er zum Eintragen anbietet
    var kal: String?        // der vorbelegte
    var erZ: Double?        // Erinnerung in Minuten vor dem Beginn, mit Uhrzeit (fehlt: keine)
    var erG: Double?        // ganztägig
    var kalNein: [String]?  // Kalender, die er ausgeschaltet hat: Ihre Termine zeigen auch die Widgets nicht
    var wg: String?         // Grund der Widgets: „g“ Graphit, sonst Schwarz mit feiner Linie
    var akz: String?        // Akzentfarbe der App als #RRGGBB

    static var beispiel: Stand {
        let texte = [("Skript Paro ausdrucken", "uni", 0), ("Geschenk für Mama", "", 0), ("Kapitel 2 kürzen", "prom", 5), ("Druckerpapier kaufen", "", -1), ("Betreuer nach Termin fragen", "prom", -1), ("Buch zurückgeben", "", -1), ("Fahrrad zur Werkstatt", "", -1), ("Belege suchen", "", -1)]
        return Stand(tag: Ablage.tag(Date()), nz: texte.enumerated().map { i, t in
            Notiz(id: "b\(i)", x: t.0, d: t.2 < 0 ? nil : Ablage.tag(Date().addingTimeInterval(Double(t.2) * 86400)), k: t.1.isEmpty ? nil : t.1)
        }, nn: texte.count)
    }
}

/// Gemeinsamer Ordner von App und Widget (App-Gruppe)
enum Ablage {
    /// SideStore und AltStore hängen beim Signieren die Team-Kennung an den Namen der Gruppe und schreiben den echten Namen als ALTAppGroups in die Info.plist;
    /// bei der Installation über Xcode (ios/mac.sh) steht er als TrackGruppe dort
    static var gruppe: String {
        if let alt = (Bundle.main.object(forInfoDictionaryKey: "ALTAppGroups") as? [String])?.first { return alt }
        if let eigen = Bundle.main.object(forInfoDictionaryKey: "TrackGruppe") as? String, eigen.hasPrefix("group."), !eigen.contains("$") { return eigen }
        return "group.de.trackapp.planer"
    }
    static var ordner: URL? { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: gruppe) }
    static var datei: URL? { ordner?.appendingPathComponent("stand.json") }
    private static var eingangDatei: URL? { ordner?.appendingPathComponent("eingang.json") }

    // Kontrollzentrum: Was die Aktion SchnellOeffnen öffnen soll, bis die App vorn ist und es abholt
    static let oeffnenDa = Notification.Name("planer.oeffnen")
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

    /// Speichert den Stand. true nur, wenn er lesbar ist und sich geändert hat (dann werden die Widgets neu gezeichnet).
    static func schreiben(_ daten: Data) -> Bool {
        guard let ort = datei, (try? JSONDecoder().decode(Stand.self, from: daten)) != nil, (try? Data(contentsOf: ort)) != daten else { return false }
        return (try? daten.write(to: ort, options: .atomic)) != nil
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
    /// Ohne Abstimmung (NSFileCoordinator) könnte ein Auftrag verloren gehen, wenn zwei zugleich lesen und schreiben.
    private static func eingangAendern(_ aendern: ([[String: Any]]) -> [[String: Any]]?) {
        guard let ort = eingangDatei else { return }
        var fehler: NSError?
        NSFileCoordinator().coordinate(writingItemAt: ort, options: .forMerging, error: &fehler) { url in
            let alt = (try? Data(contentsOf: url)).flatMap { (try? JSONSerialization.jsonObject(with: $0)) as? [[String: Any]] } ?? []
            guard let liste = aendern(alt), JSONSerialization.isValidJSONObject(liste), let daten = try? JSONSerialization.data(withJSONObject: liste) else { return }
            try? daten.write(to: url, options: .atomic)
        }
    }

    /// Merkt etwas vor (art: notiz, notizWeg, kalwahl) und liefert die Kennung des Auftrags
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
        guard let ort = datei else { return }
        var stand = lesen() ?? Stand()
        aendern(&stand)
        if let daten = try? JSONEncoder().encode(stand) { try? daten.write(to: ort, options: .atomic) }
    }

    static func notizDazu(_ text: String) {
        let id = vormerken(["art": "notiz", "x": text])
        let zeile = String((text.split(whereSeparator: \.isNewline).first ?? "").prefix(80))
        standAendern { $0.nz = ($0.nz ?? []) + [Stand.Notiz(id: "neu-" + id, x: zeile)]; $0.nn = ($0.nn ?? 0) + 1 }
    }

    /// Kalender in der Schnelleingabe gewählt: Beim nächsten Mal ist er vorbelegt, auch bevor die App den Auftrag übernommen hat
    static func kalGewaehlt(_ id: String) { standAendern { $0.kal = id } }

    /// Abhaken im Widget. Eine Notiz, die selbst erst vorgemerkt ist, wird einfach wieder gestrichen.
    static func notizWeg(_ id: String) {
        if id.hasPrefix("neu-") { erledigt([String(id.dropFirst(4))]) } else { vormerken(["art": "notizWeg", "nid": id]) }
        standAendern { $0.nz = ($0.nz ?? []).filter { $0.id != id }; $0.nn = max(0, ($0.nn ?? 1) - 1) }
    }
}
