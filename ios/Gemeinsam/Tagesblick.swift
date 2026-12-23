import CoreGraphics
import EventKit
import Foundation

/// Ein Termin für die Widgets: so wenig wie nötig, damit die Ablage klein bleibt.
struct WidgetTermin: Codable, Hashable {
    var t: String       // Titel
    var s: Double       // Beginn in Sekunden seit 1970
    var e: Double       // Ende
    var g: Bool         // ganztägig
    var f: String?      // Farbe des Kalenders als #RRGGBB
}

/// Termine für die Widgets: vom Montag der ersten Woche des Monats bis 62 Tage nach heute. Liegt in beiden Zielen: Die App legt sie zusätzlich in der App-Gruppe ab (termine.json),
/// das Widget liest sie direkt aus dem Kalender, wenn es darf, sonst aus dieser Ablage.
enum Tagesblick {
    static var datei: URL? { Ablage.ordner?.appendingPathComponent("termine.json") }

    /// Woche beginnt am Montag, egal, was am iPhone eingestellt ist (wie in der App)
    static var kalender: Calendar { var k = Calendar.current; k.firstWeekday = 2; return k }

    /// nil: Der Kalender darf nicht gelesen werden, und es liegt nichts ab
    static func lesen(_ jetzt: Date = Date()) -> [WidgetTermin]? {
        if EKEventStore.authorizationStatus(for: .event) == .fullAccess { return ausKalender(EKEventStore(), jetzt) }
        guard let ort = datei, let daten = try? Data(contentsOf: ort) else { return nil }
        return try? JSONDecoder().decode([WidgetTermin].self, from: daten)
    }

    static func ausKalender(_ lager: EKEventStore, _ jetzt: Date) -> [WidgetTermin] {
        let k = kalender, heute = k.startOfDay(for: jetzt)
        let erster = k.date(from: k.dateComponents([.year, .month], from: heute)) ?? heute
        let von = k.date(byAdding: .day, value: -6, to: erster) ?? erster
        let bis = k.date(byAdding: .day, value: 63, to: heute) ?? heute.addingTimeInterval(63 * 86400)
        let gefunden = lager.events(matching: lager.predicateForEvents(withStart: von, end: bis, calendars: nil))
        let aus = Set(Ablage.lesen()?.kalNein ?? [])
        var liste: [WidgetTermin] = []
        for termin in gefunden where termin.status != .canceled && !aus.contains(termin.calendar?.calendarIdentifier ?? "") {
            guard let beginn = termin.startDate, let ende = termin.endDate else { continue }
            liste.append(WidgetTermin(t: String((termin.title ?? "").prefix(80)), s: beginn.timeIntervalSince1970, e: ende.timeIntervalSince1970,
                                      g: termin.isAllDay, f: farbe(termin.calendar?.cgColor)))
        }
        liste.sort { $0.s < $1.s }
        return Array(liste.prefix(600))
    }

    /// Legt die Termine für die Widgets ab. true, wenn sich etwas geändert hat (dann zeichnet die App sie neu).
    @discardableResult static func merken(_ liste: [WidgetTermin]) -> Bool {
        guard let ort = datei, let daten = try? JSONEncoder().encode(liste), (try? Data(contentsOf: ort)) != daten else { return false }
        return (try? daten.write(to: ort, options: .atomic)) != nil
    }

    /// Farbe eines Kalenders als #RRGGBB
    static func farbe(_ farbe: CGColor?) -> String? {
        guard let farbe = farbe, let raum = CGColorSpace(name: CGColorSpace.sRGB),
              let rgb = farbe.converted(to: raum, intent: .defaultIntent, options: nil), let teile = rgb.components, teile.count >= 3 else { return nil }
        let stufe = { (wert: CGFloat) -> Int in max(0, min(255, Int((wert * 255).rounded()))) }
        return String(format: "#%02X%02X%02X", stufe(teile[0]), stufe(teile[1]), stufe(teile[2]))
    }

    // Auswertung für die Widgets

    /// Ein Termin mit fertigem Text für die Zeit: „10:15“, „jetzt“, „ganztägig“, „Morgen 18:00“, „Sa 13:00“, „8.1. 09:00“
    struct Zeile: Hashable { var termin: WidgetTermin; var tag: String; var zeit: String; var heute: Bool }

    /// Was noch kommt, in der Reihenfolge der Zeit, jeder Termin einmal; heute ganztägige zuerst. Vorbei ist vorbei.
    static func naechste(_ alle: [WidgetTermin], _ jetzt: Date) -> [Zeile] {
        let k = kalender, start = k.startOfDay(for: jetzt), n = jetzt.timeIntervalSince1970
        let morgen = (k.date(byAdding: .day, value: 1, to: start) ?? start.addingTimeInterval(86400)).timeIntervalSince1970
        let offen = alle.filter { $0.e > n || ($0.g && $0.e > start.timeIntervalSince1970) }
        let heute = offen.filter { $0.s < morgen }.sorted { ($0.g ? 0 : 1, $0.s) < ($1.g ? 0 : 1, $1.s) }
        let spaeter = offen.filter { $0.s >= morgen }.sorted { ($0.s, $0.g ? 0 : 1) < ($1.s, $1.g ? 0 : 1) }
        let vorn = heute.map { t -> Zeile in
            let zeit = t.g ? "ganztägig" : t.s <= n ? "bis " + uhr(t.e) : uhr(t.s)
            return Zeile(termin: t, tag: "", zeit: zeit, heute: true)
        }
        let danach = spaeter.map { t -> Zeile in
            let d = Date(timeIntervalSince1970: t.s), tage = k.dateComponents([.day], from: start, to: k.startOfDay(for: d)).day ?? 0
            let tag = tage == 1 ? "Morgen" : tage < 7 ? wochentag(d) : "\(k.component(.day, from: d)).\(k.component(.month, from: d))."
            return Zeile(termin: t, tag: tag, zeit: t.g ? "" : uhr(t.s), heute: false)
        }
        return vorn + danach
    }

    /// Farben der Termine eines Tages, höchstens vier (ein Termin über mehrere Tage zählt an jedem)
    static func marken(_ alle: [WidgetTermin], _ tag: Date) -> [String] {
        let a = kalender.startOfDay(for: tag).timeIntervalSince1970, b = (kalender.date(byAdding: .day, value: 1, to: kalender.startOfDay(for: tag)) ?? tag).timeIntervalSince1970
        return alle.filter { $0.s < b && ($0.e > a || ($0.s == $0.e && $0.s >= a)) }.prefix(4).map { $0.f ?? "" }
    }

    static func uhr(_ s: Double) -> String { form("HH:mm").string(from: Date(timeIntervalSince1970: s)) }
    static func wochentag(_ d: Date) -> String { String(form("EE").string(from: d).prefix(2)) }
    static func form(_ muster: String) -> DateFormatter { let d = DateFormatter(); d.locale = Locale(identifier: "de_DE"); d.dateFormat = muster; return d }

    /// Beispiel für die Vorschau beim Hinzufügen und die Bilder aus dem Simulator
    static func beispiel(_ jetzt: Date) -> [WidgetTermin] {
        let tag = kalender.startOfDay(for: jetzt)
        let um = { (t: Double, h: Double) -> Double in tag.timeIntervalSince1970 + t * 86400 + h * 3600 }
        let blau = "#0A84FF", gruen = "#30D158", lila = "#BF5AF2"
        return [WidgetTermin(t: "Klausur", s: um(-6, 8), e: um(-6, 10), g: false, f: blau),
                WidgetTermin(t: "Wochenende", s: um(-5, 0), e: um(-3, 23.9), g: true, f: lila),
                WidgetTermin(t: "Seminar Prothetik", s: um(0, 14), e: um(0, 15.5), g: false, f: blau),
                WidgetTermin(t: "Praxis", s: um(0, 17), e: um(0, 20), g: false, f: gruen),
                WidgetTermin(t: "Essen mit Jonas", s: um(1, 19), e: um(1, 22), g: false, f: lila),
                WidgetTermin(t: "Zahnarzt", s: um(3, 9), e: um(3, 10), g: false, f: gruen),
                WidgetTermin(t: "Kurs Kons", s: um(5, 8), e: um(5, 12), g: false, f: blau),
                WidgetTermin(t: "Klausur Paro", s: um(9, 8), e: um(9, 10), g: false, f: blau)]
    }
}
