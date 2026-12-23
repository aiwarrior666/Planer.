import AppIntents
import SwiftUI
import WidgetKit

// Inhalt der drei Home-Widgets (Kalender, Notizen, Kalender & Notizen), Aussehen wie Stride. ab v329: schwarz mit feiner Linie, Titel in Outfit mit dem Punkt der Marke,
// Gewähltes im Glas-Ring, Farbe nur an Terminen und Fälligem. Liegt in beiden Zielen: im Widget und in der App, die alles mit „-widgetbild“ für das Bild aus dem Simulator zeigt.

extension Color {
    init(_ hex: UInt32) { self.init(red: Double((hex >> 16) & 255) / 255, green: Double((hex >> 8) & 255) / 255, blue: Double(hex & 255) / 255) }
}

/// Farbe aus „#RRGGBB“; sonst die angegebene
func farbeAus(_ text: String?, _ sonst: Color) -> Color {
    guard let t = text, t.count == 7, t.hasPrefix("#"), let wert = UInt32(t.dropFirst(), radix: 16) else { return sonst }
    return Color(wert)
}

/// Farben der App (nur dunkel, wie Stride. seit v325)
struct Farben {
    let schwarz: Bool       // Grund: Schwarz mit Linie, sonst Graphit
    let blau: Color         // Akzent aus den Einstellungen
    let seite = Color(0x0A0A0B), grund = Color(0x161617), schrift = Color(0xF5F5F7), blass = Color(0xA1A1A6), leise = Color(0x8A8A90)
    let rot = Color(0xFF736A), signatur = Color(0x6366F1), spur = Color.white.opacity(0.1), linie = Color.white.opacity(0.1)

    init(_ stand: Stand? = nil) {
        schwarz = stand?.wg != "g"
        blau = farbeAus(stand?.akz, Color(0x3B82F6))
    }
}

/// Titel in Outfit wie in der App (Dateien in ios/Schrift, in beiden Zielen als UIAppFonts). Fehlt die Schrift, nimmt iOS die Systemschrift.
func outfit(_ groesse: CGFloat, fett: Bool = true) -> Font { .custom(fett ? "Outfit-SemiBold" : "Outfit-Regular", fixedSize: groesse) }

struct WidgetGrund: View {
    let f: Farben

    var body: some View {
        if f.schwarz {
            ZStack {
                Color.black
                ContainerRelativeShape().strokeBorder(Color.white.opacity(0.13), lineWidth: 1)
            }
        } else {
            GeometryReader { g in
                let b = g.size.width, h = max(g.size.height, 1)
                ZStack {
                    f.seite
                    RadialGradient(colors: [Color(0xE9E9EE).opacity(0.09), .clear], center: UnitPoint(x: 0.5, y: -0.36 * b / h), startRadius: 0, endRadius: 1.1 * b)
                }
            }
        }
    }
}

/// Abhaken einer Notiz direkt im Widget. Sie verschwindet sofort; in der App wird sie beim nächsten Öffnen gelöscht, dort mit „Rückgängig“.
struct NotizAbhaken: AppIntent {
    static var title: LocalizedStringResource = "Notiz abhaken"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Kennung")
    var kennung: String

    init() {}
    init(kennung: String) { self.kennung = kennung }

    func perform() async throws -> some IntentResult {
        Ablage.notizWeg(kennung)
        return .result()
    }
}

// MARK: Bausteine

enum Ziel {
    static let notizNeu = URL(string: "planerpunkt://schnell/notiz")!
    static let terminNeu = URL(string: "planerpunkt://schnell/termin")!
    static let notizen = URL(string: "planerpunkt://neu/notizen")!
    static let kalender = URL(string: "planerpunkt://neu/kalender")!
    static func tag(_ d: Date) -> URL { URL(string: "planerpunkt://neu/x?was=kalender:" + Ablage.tag(d)) ?? kalender }
    static func notiz(_ id: String) -> URL { id.hasPrefix("neu-") ? notizen : URL(string: "planerpunkt://neu/x?was=notiz:" + id) ?? notizen }
}

/// Titel mit dem Punkt der Marke
struct Titel: View {
    let text: String, groesse: CGFloat, f: Farben

    var body: some View {
        HStack(alignment: .lastTextBaseline, spacing: 1.5) {
            Text(text).font(outfit(groesse)).foregroundColor(f.schrift).lineLimit(1).minimumScaleFactor(0.8)
            Circle().fill(f.signatur).frame(width: max(3.5, groesse * 0.17), height: max(3.5, groesse * 0.17))
        }
    }
}

/// Glas-Ring: oben und unten hell, an den Seiten schwach
struct Ring: View {
    let rund: CGFloat

    var body: some View {
        RoundedRectangle(cornerRadius: rund, style: .continuous).fill(Color.white.opacity(0.07))
            .overlay(RoundedRectangle(cornerRadius: rund, style: .continuous).strokeBorder(
                LinearGradient(stops: [.init(color: .white.opacity(0.5), location: 0), .init(color: .white.opacity(0.12), location: 0.35), .init(color: .white.opacity(0.12), location: 0.65), .init(color: .white.opacity(0.4), location: 1)],
                               startPoint: .top, endPoint: .bottom), lineWidth: 0.8))
    }
}

/// Runder Knopf mit Plus: öffnet die Schnelleingabe
struct Plus: View {
    let ziel: URL, name: String, f: Farben

    var body: some View {
        Link(destination: ziel) {
            Image(systemName: "plus").font(.system(size: 12, weight: .semibold)).foregroundColor(f.blau)
                .frame(width: 26, height: 26).background(Ring(rund: 13))
        }
        .accessibilityLabel(name)
    }
}

/// Marken eines Tags: ein Punkt oder eine Kapsel mit einem Abschnitt je Termin
struct Marken: View {
    let farben: [String], f: Farben

    var body: some View {
        HStack(spacing: 0) {
            ForEach(Array(farben.enumerated()), id: \.offset) { _, x in
                farbeAus(x, f.blau).frame(width: farben.count == 1 ? 4.5 : 5)
            }
        }
        .frame(height: 4.5).clipShape(Capsule())
        .frame(maxWidth: .infinity, minHeight: 4.5, maxHeight: 4.5)
    }
}

/// Eine Zeile Termin: Strich in der Farbe des Kalenders, Titel, rechts Tag und Zeit
struct TerminZeile: View {
    let z: Tagesblick.Zeile, f: Farben, hoehe: CGFloat

    var body: some View {
        HStack(spacing: 7) {
            RoundedRectangle(cornerRadius: 1.5, style: .continuous).fill(farbeAus(z.termin.f, f.blau)).frame(width: 3, height: 15)
            Text(z.termin.t.isEmpty ? "Ohne Titel" : z.termin.t).font(.system(size: 13, weight: .medium)).foregroundColor(z.heute ? f.schrift : f.schrift.opacity(0.82)).lineLimit(1)
            Spacer(minLength: 4)
            HStack(spacing: 4) {
                if !z.tag.isEmpty { Text(z.tag).font(.system(size: 11)).foregroundColor(f.leise) }
                if !z.zeit.isEmpty { Text(z.zeit).font(.system(size: 11.5, design: .monospaced)).foregroundColor(z.heute ? f.schrift : f.blass) }
            }
            .lineLimit(1).fixedSize()
        }
        .frame(height: hoehe)
    }
}

/// Eine Zeile Notiz: Kreis zum Abhaken, Text (Tipp öffnet sie), Fälliges rechts in Farbe
struct NotizZeile: View {
    let n: Stand.Notiz, heute: String, f: Farben, hoehe: CGFloat, verweis: Bool
    /// Kleines Widget: nur die Fahne in ihrer Farbe, sonst bleibt vom Text nichts übrig
    var knapp = false

    var body: some View {
        HStack(spacing: 6) {
            Button(intent: NotizAbhaken(kennung: n.id)) {
                Image(systemName: "circle").font(.system(size: 17, weight: .light)).foregroundColor(f.leise).frame(width: 22, height: hoehe).contentShape(Rectangle())
            }
            .buttonStyle(.plain).accessibilityLabel("\(n.x) abhaken")
            if verweis { Link(destination: Ziel.notiz(n.id)) { inhalt } } else { inhalt }
        }
        .frame(height: hoehe)
    }

    private var inhalt: some View {
        HStack(spacing: 6) {
            Text(n.x).font(.system(size: 13)).foregroundColor(f.schrift).lineLimit(1)
            Spacer(minLength: 2)
            if let d = n.d {
                HStack(spacing: 3) {
                    Image(systemName: "flag.fill").font(.system(size: 8))
                    if !knapp { Text(d == heute ? "Heute" : NotizZeile.kurz(d)).font(.system(size: 11, weight: d <= heute ? .semibold : .regular)) }
                }
                .foregroundColor(d < heute ? f.rot : d == heute ? f.blau : f.leise).fixedSize()
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading).contentShape(Rectangle())
    }

    static func kurz(_ tag: String) -> String {
        guard let d = Ablage.datum(tag) else { return "" }
        let k = Tagesblick.kalender
        return "\(k.component(.day, from: d)).\(k.component(.month, from: d))."
    }
}

/// Satz statt Zeilen: leer oder kein Zugriff
struct Hinweis: View {
    let text: String, f: Farben

    var body: some View {
        Text(text).font(.system(size: 12.5)).foregroundColor(f.blass).fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private let kalenderZu = "Öffne Planer. und verbinde deinen Kalender."

// MARK: Kalender

/// Kalender klein: Tag groß, darunter die nächsten zwei Termine
struct KalenderKlein: View {
    let termine: [WidgetTermin]?, jetzt: Date, f: Farben

    var body: some View {
        let l = Tagesblick.naechste(termine ?? [], jetzt)
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline, spacing: 0) {
                Titel(text: "\(Tagesblick.kalender.component(.day, from: jetzt))", groesse: 34, f: f)
                Spacer(minLength: 4)
                Text(Tagesblick.form("EEEE").string(from: jetzt)).font(.system(size: 12, weight: .medium)).foregroundColor(f.blass).lineLimit(1).minimumScaleFactor(0.7)
            }
            Spacer(minLength: 4)
            if termine == nil { Hinweis(text: kalenderZu, f: f) } else if l.isEmpty { Hinweis(text: "Nichts geplant", f: f) }
            VStack(alignment: .leading, spacing: 7) {
                ForEach(Array(l.prefix(2)), id: \.self) { z in
                    HStack(spacing: 7) {
                        RoundedRectangle(cornerRadius: 1.5, style: .continuous).fill(farbeAus(z.termin.f, f.blau)).frame(width: 3, height: 28)
                        VStack(alignment: .leading, spacing: 1) {
                            Text(z.termin.t.isEmpty ? "Ohne Titel" : z.termin.t).font(.system(size: 13, weight: .medium)).foregroundColor(f.schrift).lineLimit(1)
                            Text([z.tag, z.zeit].filter { !$0.isEmpty }.joined(separator: " ")).font(.system(size: 11)).monospacedDigit().foregroundColor(f.blass).lineLimit(1)
                        }
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

/// Kalender mittel: links der Tag, rechts die nächsten vier Termine
struct KalenderMittel: View {
    let termine: [WidgetTermin]?, jetzt: Date, f: Farben

    var body: some View {
        let l = Tagesblick.naechste(termine ?? [], jetzt)
        HStack(alignment: .top, spacing: 14) {
            VStack(alignment: .leading, spacing: 0) {
                Link(destination: Ziel.kalender) {
                    VStack(alignment: .leading, spacing: 0) {
                        Titel(text: "\(Tagesblick.kalender.component(.day, from: jetzt))", groesse: 38, f: f)
                        Text(Tagesblick.form("EEEE").string(from: jetzt)).font(.system(size: 12, weight: .medium)).foregroundColor(f.blass).lineLimit(1).minimumScaleFactor(0.8)
                    }
                }
                Spacer(minLength: 0)
                Plus(ziel: Ziel.terminNeu, name: "Termin eintragen", f: f)
            }
            .frame(width: 78, alignment: .leading)
            Rectangle().fill(f.linie).frame(width: 0.5)
            Link(destination: Ziel.kalender) {
                VStack(alignment: .leading, spacing: 0) {
                    if termine == nil { Hinweis(text: kalenderZu, f: f).padding(.top, 6) } else if l.isEmpty { Hinweis(text: "Nichts geplant", f: f).padding(.top, 6) }
                    ForEach(Array(l.prefix(4)), id: \.self) { TerminZeile(z: $0, f: f, hoehe: 30) }
                    Spacer(minLength: 0)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

/// Monat als Raster: heute im Ring, Marken in den Farben der Kalender; ein Tipp öffnet den Tag
struct MonatRaster: View {
    let termine: [WidgetTermin], jetzt: Date, f: Farben, hoehe: CGFloat

    /// Tage des Monats mit Lücken davor und danach
    static func wochen(_ jetzt: Date) -> [[Date?]] {
        let k = Tagesblick.kalender, erster = k.date(from: k.dateComponents([.year, .month], from: jetzt)) ?? jetzt
        let zahl = k.range(of: .day, in: .month, for: erster)?.count ?? 30, vor = (k.component(.weekday, from: erster) + 5) % 7
        var tage: [Date?] = Array(repeating: nil, count: vor)
        for i in 0..<zahl { tage.append(k.date(byAdding: .day, value: i, to: erster)) }
        while tage.count % 7 != 0 { tage.append(nil) }
        return stride(from: 0, to: tage.count, by: 7).map { Array(tage[$0..<$0 + 7]) }
    }

    var body: some View {
        let wochen = MonatRaster.wochen(jetzt), zeile = min(37, (hoehe - 15) / CGFloat(max(wochen.count, 1)))
        VStack(spacing: 0) {
            HStack(spacing: 0) {
                ForEach(Array(["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].enumerated()), id: \.offset) { _, t in
                    Text(t).font(.system(size: 10, weight: .semibold)).foregroundColor(f.leise).frame(maxWidth: .infinity)
                }
            }
            .frame(height: 15)
            ForEach(Array(wochen.enumerated()), id: \.offset) { _, woche in
                HStack(spacing: 0) {
                    ForEach(Array(woche.enumerated()), id: \.offset) { i, tag in
                        if let tag = tag { Link(destination: Ziel.tag(tag)) { zelle(tag, i > 4) } } else { Color.clear.frame(maxWidth: .infinity) }
                    }
                }
                .frame(height: zeile)
            }
        }
    }

    private func zelle(_ tag: Date, _ ende: Bool) -> some View {
        let heute = Tagesblick.kalender.isDate(tag, inSameDayAs: jetzt)
        return VStack(spacing: 1.5) {
            Text("\(Tagesblick.kalender.component(.day, from: tag))").font(.system(size: 13, weight: heute ? .semibold : .regular, design: .monospaced))
                .foregroundColor(heute ? f.blau : ende ? f.blass : f.schrift)
            Marken(farben: Tagesblick.marken(termine, tag), f: f)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background { if heute { Ring(rund: 9).padding(.horizontal, 4).padding(.vertical, 0.5) } }
        .contentShape(Rectangle())
    }
}

/// Kalender groß: Monat mit Marken, darunter die nächsten Termine
struct KalenderGross: View {
    let termine: [WidgetTermin]?, jetzt: Date, f: Farben

    var body: some View {
        let l = Tagesblick.naechste(termine ?? [], jetzt)
        GeometryReader { g in
            // Unten Platz für drei Termine, der Rest gehört dem Monat
            let unten: CGFloat = 3 * 26 + 15, monat = g.size.height - unten - 30
            VStack(alignment: .leading, spacing: 0) {
                HStack {
                    Titel(text: Tagesblick.form("LLLL").string(from: jetzt), groesse: 19, f: f)
                    Spacer(minLength: 0)
                    Plus(ziel: Ziel.terminNeu, name: "Termin eintragen", f: f)
                }
                .frame(height: 30)
                MonatRaster(termine: termine ?? [], jetzt: jetzt, f: f, hoehe: monat).frame(height: monat, alignment: .top)
                Rectangle().fill(f.linie).frame(height: 0.5).padding(.vertical, 7)
                Link(destination: Ziel.kalender) {
                    VStack(alignment: .leading, spacing: 0) {
                        if termine == nil { Hinweis(text: kalenderZu, f: f) } else if l.isEmpty { Hinweis(text: "Nichts geplant", f: f) }
                        ForEach(Array(l.prefix(3)), id: \.self) { TerminZeile(z: $0, f: f, hoehe: 26) }
                        Spacer(minLength: 0)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                }
            }
        }
    }
}

// MARK: Notizen

/// Notizen: Kopf mit Zahl und Plus, darunter so viele, wie passen
struct NotizenAnsicht: View {
    let notizen: [Stand.Notiz], zahl: Int, jetzt: Date, klein: Bool, f: Farben

    var body: some View {
        GeometryReader { g in
            let hoehe: CGFloat = klein ? 24 : 27, platz = max(0, Int((g.size.height - 32) / hoehe)), zeilen = Array(notizen.prefix(platz))
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 7) {
                    Titel(text: "Notizen", groesse: klein ? 16 : 19, f: f)
                    Spacer(minLength: 0)
                    if zahl > zeilen.count { Text("\(zahl)").font(.system(size: 12, design: .monospaced)).foregroundColor(f.leise) }
                    if !klein { Plus(ziel: Ziel.notizNeu, name: "Notiz schreiben", f: f) }
                }
                .frame(height: 28).padding(.bottom, 4)
                if notizen.isEmpty { Hinweis(text: "Alles erledigt", f: f) }
                ForEach(zeilen, id: \.id) { NotizZeile(n: $0, heute: Ablage.tag(jetzt), f: f, hoehe: hoehe, verweis: !klein, knapp: klein) }
                Spacer(minLength: 0)
            }
        }
    }
}

// MARK: Kalender & Notizen

/// Groß, beides zusammen: Datum, die Woche mit Marken, die nächsten Termine, darunter die Notizen. Hat eine Seite wenig, bekommt die andere den Platz.
struct KombiAnsicht: View {
    let notizen: [Stand.Notiz], zahl: Int, termine: [WidgetTermin]?, jetzt: Date, f: Farben

    var body: some View {
        let l = Tagesblick.naechste(termine ?? [], jetzt)
        GeometryReader { g in
            // Kopf, Woche, Linie und Kopf der Notizen sind fest; der Rest teilt sich in gleich hohe Zeilen
            let fest: CGFloat = 30 + 50 + 17 + 28, platz = max(4, Int((g.size.height - fest) / 25)), zeile = min(30, (g.size.height - fest) / CGFloat(platz))
            let t = min(l.count, max(platz - max(notizen.count, 1), (platz + 1) / 2)), tz = max(t, 1), nz = min(notizen.count, platz - tz)
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Link(destination: Ziel.kalender) {
                        HStack(alignment: .firstTextBaseline, spacing: 8) {
                            Titel(text: Tagesblick.form("EEEE").string(from: jetzt), groesse: 19, f: f)
                            Text(Tagesblick.form("d. MMMM").string(from: jetzt)).font(.system(size: 12)).foregroundColor(f.blass).lineLimit(1)
                        }
                    }
                    Spacer(minLength: 0)
                    Plus(ziel: Ziel.terminNeu, name: "Termin eintragen", f: f)
                }
                .frame(height: 30)
                woche.frame(height: 42).padding(.top, 2).padding(.bottom, 6)
                Link(destination: Ziel.kalender) {
                    VStack(alignment: .leading, spacing: 0) {
                        if termine == nil { Hinweis(text: kalenderZu, f: f).frame(height: zeile) } else if l.isEmpty { Hinweis(text: "Keine Termine", f: f).frame(height: zeile) }
                        ForEach(Array(l.prefix(t)), id: \.self) { TerminZeile(z: $0, f: f, hoehe: zeile) }
                    }
                }
                Rectangle().fill(f.linie).frame(height: 0.5).padding(.vertical, 8)
                HStack(spacing: 7) {
                    Link(destination: Ziel.notizen) { Titel(text: "Notizen", groesse: 16, f: f) }
                    Spacer(minLength: 0)
                    if zahl > nz { Text("\(zahl)").font(.system(size: 12, design: .monospaced)).foregroundColor(f.leise) }
                    Plus(ziel: Ziel.notizNeu, name: "Notiz schreiben", f: f)
                }
                .frame(height: 28)
                if notizen.isEmpty { Hinweis(text: "Alles erledigt", f: f).frame(height: zeile) }
                ForEach(Array(notizen.prefix(max(0, nz))), id: \.id) { NotizZeile(n: $0, heute: Ablage.tag(jetzt), f: f, hoehe: zeile, verweis: true) }
                Spacer(minLength: 0)
            }
        }
    }

    /// Sieben Tage ab Montag, heute im Ring
    private var woche: some View {
        let k = Tagesblick.kalender, start = k.startOfDay(for: jetzt), montag = k.date(byAdding: .day, value: -((k.component(.weekday, from: start) + 5) % 7), to: start) ?? start
        let tage = (0..<7).map { k.date(byAdding: .day, value: $0, to: montag) ?? montag }
        return HStack(spacing: 0) {
            ForEach(Array(tage.enumerated()), id: \.offset) { i, tag in
                let heute = k.isDate(tag, inSameDayAs: jetzt)
                Link(destination: Ziel.tag(tag)) {
                    VStack(spacing: 1.5) {
                        Text(["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"][i]).font(.system(size: 10, weight: .semibold)).foregroundColor(heute ? f.schrift : f.leise)
                        Text("\(k.component(.day, from: tag))").font(.system(size: 14, weight: heute ? .semibold : .regular, design: .monospaced)).foregroundColor(heute ? f.blau : i > 4 ? f.blass : f.schrift)
                        Marken(farben: Tagesblick.marken(termine ?? [], tag), f: f)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background { if heute { Ring(rund: 12).padding(.horizontal, 2) } }
                    .contentShape(Rectangle())
                }
            }
        }
    }
}
