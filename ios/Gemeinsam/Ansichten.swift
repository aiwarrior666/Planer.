import AppIntents
import SwiftUI

// Inhalt der Widgets „Notizen“ und seit 1.2 „Überblick“ (das Widget „Heute“ mit Routinen und Aufgaben gibt es seit 0.7 nicht mehr: Beides ist aus der App ausgebaut). Liegt in beiden Zielen: im Widget selbst und in der App, die ihn mit „-widgetbild“ für das Bild aus dem Simulator zeigt.

extension Color {
    init(_ hex: UInt32) { self.init(red: Double((hex >> 16) & 255) / 255, green: Double((hex >> 8) & 255) / 255, blue: Double(hex & 255) / 255) }
}

/// Farben wie in der Web-App (dunkel und hell). Seit 2.4 Graphit wie die App v181 (fast schwarz, neutrales Glas, weißes Licht); 2.1 bis 2.3 Nachtblau („Aurora“, v161).
struct Farben {
    let dunkel: Bool
    /// Ab 4.0 (v266, sein Wort 11.12.: „ganz schwarz wie der Hintergrund, nur mit Linien wie in iOS angedeutet“, seine Wahl A): Grund der Home-Widgets schwarz
    let schwarz: Bool
    let seite, grund, schrift, blass, blau, indigo, gruen, orange, lila, rot, spur: Color
    /// Licht hinter der Seite: Farbe und Stärke wie --licht und --amb-k der App
    let schein: Color
    init(dunkel: Bool, schwarz: Bool = false) {
        self.dunkel = dunkel
        self.schwarz = dunkel && schwarz
        seite = Color(dunkel ? 0x0A0A0B : 0xEEF1F8)
        grund = Color(dunkel ? 0x161617 : 0xFFFFFF)
        schrift = Color(dunkel ? 0xF5F5F7 : 0x0B1220)
        blass = Color(dunkel ? 0xA1A1A6 : 0x566079)
        blau = Color(dunkel ? 0x3B82F6 : 0x2563EB)
        indigo = Color(dunkel ? 0x6366F1 : 0x4F46E5)   // Ende des Verlaufs wie --accent2 (Linie der Pflichten, ab 3.1)
        gruen = Color(dunkel ? 0x34D399 : 0x047857)
        orange = Color(dunkel ? 0xFB923C : 0xEA580C)
        lila = Color(dunkel ? 0xC084FC : 0x9333EA)
        rot = Color(dunkel ? 0xFF5A50 : 0xC8001A)
        spur = dunkel ? Color(0xFFFFFF).opacity(0.1) : Color(0xE6EAF3)
        schein = Color(dunkel ? 0xE9E9EE : 0x9DB3FF).opacity(dunkel ? 0.09 : 0.38)
    }
}

/// Titel und Zahlen in Outfit wie in der App (Dateien in ios/Schrift, in beiden Zielen als UIAppFonts). Fehlt die Schrift, nimmt iOS die Systemschrift.
func outfit(_ groesse: CGFloat, fett: Bool = true) -> Font { .custom(fett ? "Outfit-SemiBold" : "Outfit-Regular", fixedSize: groesse) }

/// Grund der Widgets (ab 2.1, sein Wort vom 1.12.: „Widgets an App anpassen“): wie die Seite der App. Seit 2.3 mit einem ruhigen neutralen Licht von oben wie die App v164
/// (2.1 Blau mit Orange, 2.2 Blau mit Indigo; sein Wort: „überleg dir was Besseres als diese Farben einblenden“). Bis 2.0 schwarz wie Apples eigene Widgets.
struct WidgetGrund: View {
    let f: Farben

    var body: some View {
        if f.schwarz {
            // Ab 4.0: reines Schwarz wie sein Hintergrund, nur eine feine Linie ringsum zeigt den Rand (Form des Widgets von iOS)
            ZStack {
                Color.black
                ContainerRelativeShape().strokeBorder(Color.white.opacity(0.13), lineWidth: 1)
            }
        } else {
            GeometryReader { g in
                let b = g.size.width, h = max(g.size.height, 1)
                ZStack {
                    f.seite
                    RadialGradient(colors: [f.schein, .clear], center: UnitPoint(x: 0.5, y: -0.36 * b / h), startRadius: 0, endRadius: 1.1 * b)
                }
            }
        }
    }
}

/// Farben der Home-Widgets (ab 4.0): immer dunkel (seit 3.6), Grund nach der Wahl in Track. (Einstellungen → Widget; ohne Stand schwarz)
func widgetFarben(_ stand: Stand?) -> Farben { Farben(dunkel: true, schwarz: stand?.wg != "g") }

/// Solange die App noch keinen Stand geschickt hat
struct Leer: View {
    let f: Farben

    var body: some View {
        Text("Öffne Track., um deine Notizen zu laden.").font(.system(size: 13)).foregroundColor(f.blass)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}

/// Abhaken einer Notiz direkt im Widget (ohne die App zu öffnen). Die Notiz verschwindet sofort aus dem Widget;
/// in der App wird sie beim nächsten Öffnen gelöscht, dort mit „Rückgängig“.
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

/// Kapsel zum schnellen Eintragen im Widget: Plus in der Farbe des Bereichs, dahinter das Wort. Notiz und Ausgabe öffnen die Schnelleingabe (Schnell.swift),
/// seit 1.6 auch Termin (1.4 und 1.5 öffneten die App mit dem Blatt „Termin“). Seit v131 gibt es auf Heute keine Reihe mit Schnell-Knöpfen mehr (sein Wunsch): Hier ist ihr Platz.
func widgetKnopf(_ titel: String, _ ziel: String, _ farbe: Color, _ f: Farben) -> some View {
    Link(destination: URL(string: ziel)!) {
        HStack(spacing: 3) {
            Image(systemName: "plus").font(.system(size: 10, weight: .bold)).foregroundColor(farbe)
            Text(titel).font(.system(size: 12, weight: .medium)).foregroundColor(f.schrift).lineLimit(1)
        }
        .padding(.horizontal, 9).frame(height: 26).background(f.spur).clipShape(Capsule())
    }
    .fixedSize()
}

/// Widget „Notizen“: die neuesten Notizen, jede mit Kreis zum Abhaken. Die Knöpfe „Notiz“, „Ausgabe“ und seit 1.4 „Termin“ (mittel, groß) siehe widgetKnopf.
struct NotizenAnsicht: View {
    let notizen: [Stand.Notiz]
    let zeilen: Int
    let knoepfe: Bool
    let f: Farben

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 6) {
                // Mit drei Knöpfen wird es eng (mittel 306 Punkte breit): Dann kürzt der Titel, nie ein Knopf
                Text("Notizen").font(outfit(15.5)).foregroundColor(f.schrift).lineLimit(1).layoutPriority(-1)
                Spacer(minLength: 0)
                if knoepfe {
                    widgetKnopf("Notiz", "planerpunkt://schnell/notiz", f.blau, f)
                    widgetKnopf("Ausgabe", "planerpunkt://schnell/ausgabe", f.orange, f)
                    widgetKnopf("Termin", "planerpunkt://schnell/termin", f.blau, f)
                }
            }
            .frame(height: 28)
            if notizen.isEmpty {
                Text("Keine Notizen").font(.system(size: 13)).foregroundColor(f.blass).frame(maxWidth: .infinity, maxHeight: .infinity)
            } else {
                ForEach(Array(notizen.prefix(zeilen)), id: \.id) { notiz in
                    HStack(spacing: 5) {
                        Button(intent: NotizAbhaken(kennung: notiz.id)) {
                            Image(systemName: "circle").font(.system(size: 17, weight: .light)).foregroundColor(f.blass).frame(width: 24, height: 30)
                        }
                        .buttonStyle(.plain)
                        Text(notiz.x).font(.system(size: 13)).foregroundColor(f.schrift).lineLimit(1)
                    }
                    .frame(height: 30, alignment: .leading)
                }
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

/// Widget „Überblick“ (ab 1.2): bis zu vier Zahlen aus der App (Gym, Gewicht, Laufen, Vermögen oder Budget), je mit der Kennfarbe des Bereichs.
/// Klein zwei, mittel vier im Raster. Ein Tipp öffnet die App.
struct UeberblickAnsicht: View {
    let zahlen: [Stand.Zahl]
    let klein: Bool
    let f: Farben

    var body: some View {
        let liste = Array(zahlen.prefix(klein ? 2 : 4))
        if liste.isEmpty {
            Text("Öffne Track., um deine Zahlen zu laden.").font(.system(size: 13)).foregroundColor(f.blass)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        } else if klein {
            VStack(alignment: .leading, spacing: 10) {
                ForEach(Array(liste.enumerated()), id: \.offset) { feld($0.element) }
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        } else {
            let spalten = [GridItem(.flexible(), spacing: 14, alignment: .topLeading), GridItem(.flexible(), spacing: 14, alignment: .topLeading)]
            LazyVGrid(columns: spalten, alignment: .leading, spacing: 12) {
                ForEach(Array(liste.enumerated()), id: \.offset) { feld($0.element) }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }

    private func farbe(_ bereich: String) -> Color {
        switch bereich {
        case "gewicht": return f.lila
        case "haushalt": return f.orange
        case "training", "cardio": return f.gruen
        default: return f.blau
        }
    }

    private func feld(_ z: Stand.Zahl) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            HStack(spacing: 5) {
                Circle().fill(farbe(z.b)).frame(width: 6, height: 6)
                Text(z.t).font(.system(size: 11, weight: .medium)).foregroundColor(f.blass).lineLimit(1)
            }
            Text(z.w).font(outfit(18)).foregroundColor(f.schrift).lineLimit(1).minimumScaleFactor(0.7)
            Text(z.s).font(.system(size: 11)).foregroundColor(f.blass).lineLimit(1).minimumScaleFactor(0.8)
        }
    }
}

/// Farbe aus „#RRGGBB“ (Farbe eines Kalenders); sonst die angegebene
func farbeAus(_ text: String?, _ sonst: Color) -> Color {
    guard let t = text, t.count == 7, t.hasPrefix("#"), let wert = UInt32(t.dropFirst(), radix: 16) else { return sonst }
    return Color(wert)
}

/// Farbe eines Bereichs im Fortschritt (ab 3.8, wie --pf-… in der App)
/// Farben der Bereiche wie in der Lernuhr (ab 3.8, v242; sein Wort: „gleiche Farben wie in der Lernuhr, alles einheitlich“): je ein Verlauf, hell und dunkel gleich
func bereichFarben(_ c: String?, _ f: Farben) -> [Color] {
    switch c {
    case "uni": return [Color(0x3B82F6), Color(0x4F46E5)]
    case "prom": return [Color(0xFB923C), Color(0xFBBF24)]
    case "sport": return [Color(0x34D399), Color(0x22D3EE)]
    case "todo": return [Color(0xC084FC), Color(0xF472B6)]
    case "eig": return [Color(0x22D3EE), Color(0x3B82F6)]
    default: return [f.blau, f.blau]
    }
}

/// Linie der Pflichten (ab 3.1, v236; wie auf Heute in der App). Ab 3.8 (v242): je Bereich ein Stück in seiner Farbe, so breit, wie seine Prio wiegt
/// (gefüllter Anteil = Prozent); ohne Prio (Stand vor v242) gleich lang. Ist alles erledigt, wird sie grün.
struct PflichtLinie: View {
    let teile: [Stand.Pflicht]
    let f: Farben

    var body: some View {
        let fertig = !teile.isEmpty && teile.allSatisfy { ($0.v ?? 0) >= 1 }
        let summe = max(1, teile.reduce(0) { $0 + Ablage.gewicht($1) })
        GeometryReader { g in
            let frei = max(0, g.size.width - CGFloat(max(0, teile.count - 1)) * 3)
            HStack(spacing: 3) {
                ForEach(teile, id: \.id) { x in
                    let breite = frei * CGFloat(Ablage.gewicht(x) / summe)
                    ZStack(alignment: .leading) {
                        Capsule().fill(f.schrift.opacity(0.1))   // leere Spur: f.spur wäre hell kaum zu sehen
                        let farben = fertig ? [f.gruen, f.gruen] : bereichFarben(x.c, f)
                        Capsule().fill(LinearGradient(colors: farben, startPoint: .leading, endPoint: .trailing))
                            .frame(width: breite * CGFloat(min(1, max(0, x.v ?? 0))))
                            .shadow(color: farben[0].opacity(0.55), radius: 4)   // Leuchten wie in der App
                    }
                    .frame(width: breite)
                }
            }
        }
        .frame(height: 5)
    }
}

/// Stand der Pflichten als Zahl: „60 %“, alles erledigt ein Haken
func pflichtZahl(_ pf: Stand.Pflichten, _ teile: [Stand.Pflicht], _ f: Farben, _ groesse: CGFloat) -> some View {
    Group {
        if !teile.isEmpty && teile.allSatisfy({ ($0.v ?? 0) >= 1 }) {
            Image(systemName: "checkmark").font(.system(size: groesse - 1, weight: .bold)).foregroundColor(f.gruen)
        } else {
            Text("\(Int((pf.w * 100).rounded())) %").font(.system(size: groesse, weight: .medium)).monospacedDigit().foregroundColor(f.schrift)
        }
    }
}

/// Abhaken einer Pflicht im Widget „Pflichten“, ohne die App zu öffnen (ab 3.1)
struct PflichtAbhaken: AppIntent {
    static var title: LocalizedStringResource = "Pflicht abhaken"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Kennung")
    var kennung: String

    init() {}
    init(kennung: String) { self.kennung = kennung }

    func perform() async throws -> some IntentResult {
        Ablage.pflichtUm(kennung)
        return .result()
    }
}

/// Widget „Pflichten“ (ab 3.1, sein Wunsch 9.12.: Fortschritt der Pflichtaufgaben im Widget): oben Wort und Stand, die Linie, darunter je Pflicht eine Zeile.
/// Der Kreis hakt ab (nur Pflichten zum Abhaken); To-dos zeigen „erledigt/alle“, Sport einen Haken, sobald eingetragen. Ein Tipp daneben öffnet Heute.
struct PflichtenAnsicht: View {
    let stand: Stand?
    let jetzt: Date
    let f: Farben

    var body: some View {
        if let s = stand, let pf = Ablage.heutig(s, jetzt) {
            let teile = pf.l.filter { $0.v != nil }
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 6) {
                    Text("Pflichten").font(outfit(15.5)).foregroundColor(f.schrift).lineLimit(1)
                    Spacer(minLength: 0)
                    if !teile.isEmpty { pflichtZahl(pf, teile, f, 13) }
                }
                .frame(height: 22)
                if teile.isEmpty {
                    Text("Heute frei").font(.system(size: 13)).foregroundColor(f.blass).frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    PflichtLinie(teile: teile, f: f).padding(.top, 8).padding(.bottom, 6)
                    ForEach(Array(teile.prefix(4)), id: \.id) { zeile($0) }
                    if teile.count > 4 {
                        Text("+ \(teile.count - 4) weitere").font(.system(size: 11.5)).foregroundColor(f.blass).frame(height: 15, alignment: .leading)
                    }
                    Spacer(minLength: 0)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        } else {
            Text("Öffne Track., um deine Pflichten zu laden.").font(.system(size: 13)).foregroundColor(f.blass)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        }
    }

    @ViewBuilder private func zeile(_ x: Stand.Pflicht) -> some View {
        let voll = (x.v ?? 0) >= 1
        HStack(spacing: 5) {
            if x.a.isEmpty {
                Button(intent: PflichtAbhaken(kennung: x.id)) { kreis(voll) }.buttonStyle(.plain)
            } else {
                kreis(voll)
            }
            Text(x.t).font(.system(size: 13, weight: voll ? .medium : .regular)).foregroundColor(voll ? f.schrift : f.blass).lineLimit(1)
            Spacer(minLength: 4)
            if x.g != nil, let v = x.v {   // gezählt (To-dos, Uni und Promotion): ab 3.8 Prozent statt „2/5“ (sein Wort 9.12.: „keine 1/4, es ist %-Anzeige einfach“)
                Text("\(Int((v * 100).rounded())) %").font(.system(size: 12)).monospacedDigit().foregroundColor(f.blass)
            }
        }
        .frame(height: 23)
    }

    private func kreis(_ voll: Bool) -> some View {
        Image(systemName: voll ? "checkmark.circle.fill" : "circle").font(.system(size: 16, weight: voll ? .regular : .light))
            .foregroundColor(voll ? f.schrift : f.blass).frame(width: 22, height: 23)
    }
}

/// Großes Widget „Notizen & Kalender“ (ab 1.4, sein Wunsch vom 26.11.: „ein großes Widget mit Hälfte letzte Notizen … und Kalender drunter mit meinen Sachen
/// von heute und morgen/übermorgen, so wie bei Apple, aber vereint in einem“). Oben die neuesten Notizen mit Kreis zum Abhaken wie im Widget „Notizen“,
/// darunter die Termine von heute bis übermorgen wie in Apples Kalender-Widget „Liste“: je Tag eine kleine Überschrift, je Termin ein Strich in der Farbe
/// seines Kalenders, Titel und Uhrzeit. Ein Termin von heute verschwindet, sobald er vorbei ist. Was nicht mehr passt, zählt „+ n weitere“.
/// Knöpfe: „+ Notiz“ und „+ Ausgabe“ über den Notizen (Schnelleingabe), „+ Termin“ über den Terminen (Blatt in der App); ein Tipp auf die Termine öffnet die Übersicht in der App.
/// Ab 2.1 (sein Wunsch vom 1.12. mit Bild von Apples Widget „Als Nächstes“): über den Terminen das Datum wie bei Apple (Wochentag rot, Tag groß), ein Tipp darauf öffnet Apples Kalender.
/// Die Termine von heute stehen deshalb ohne Überschrift direkt darunter, die anderen Tage in Großbuchstaben.
struct TagAnsicht: View {
    let notizen: [Stand.Notiz]
    let termine: [WidgetTermin]?
    let jetzt: Date
    let f: Farben
    /// Ab 3.1 (v236): Pflichten des Tages; die Linie steht im Kopf zwischen Datum und „+ Termin“, ein Tipp öffnet Heute
    var pflichten: Stand.Pflichten? = nil

    private enum Zeile: Hashable { case tag(String), termin(WidgetTermin, String), mehr(Int), leer(String) }

    /// Höhen in Punkten. Platz für die Termine: groß auf dem iPhone 12 Pro 354 Punkte hoch, abzüglich Rand (2 × 16), Notizen (26 + 4 × 27), Linie (17) und Kopf mit Datum (45).
    private let platz: CGFloat = 126, hTag: CGFloat = 19, hTermin: CGFloat = 22, hMehr: CGFloat = 17

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            VStack(alignment: .leading, spacing: 0) {
                kopf("Notizen", [("Notiz", "planerpunkt://schnell/notiz", f.blau), ("Ausgabe", "planerpunkt://schnell/ausgabe", f.orange)])
                if notizen.isEmpty {
                    Text("Keine Notizen").font(.system(size: 13)).foregroundColor(f.blass).frame(height: 27)
                } else {
                    ForEach(Array(notizen.prefix(4)), id: \.id) { notiz in
                        HStack(spacing: 5) {
                            Button(intent: NotizAbhaken(kennung: notiz.id)) {
                                Image(systemName: "circle").font(.system(size: 17, weight: .light)).foregroundColor(f.blass).frame(width: 24, height: 27)
                            }
                            .buttonStyle(.plain)
                            // Ab 1.5: Tipp auf den Text öffnet den Planer bei den Notizen
                            Link(destination: URL(string: "planerpunkt://neu/notizen")!) {
                                Text(notiz.x).font(.system(size: 13)).foregroundColor(f.schrift).lineLimit(1).frame(maxWidth: .infinity, alignment: .leading)
                            }
                        }
                        .frame(height: 27, alignment: .leading)
                    }
                }
            }
            .frame(height: 134, alignment: .topLeading)
            Rectangle().fill(f.spur).frame(height: 0.5).padding(.vertical, 8)
            HStack(alignment: .top, spacing: 6) {
                // Ab 3.0 öffnet das Datum den Kalender in Track. wie die Termine darunter (sein Wort 8.12.: „erst Track, dann Apple-Kalender macht keinen Sinn“; bis 2.9 Apples Kalender)
                Link(destination: URL(string: "planerpunkt://neu/kalender")!) {
                    VStack(alignment: .leading, spacing: -2) {
                        Text(TagAnsicht.wochentag.string(from: jetzt).uppercased()).font(.system(size: 11, weight: .semibold)).foregroundColor(f.rot)
                        Text(String(Calendar.current.component(.day, from: jetzt))).font(outfit(29, fett: false)).foregroundColor(f.schrift)
                    }
                    .frame(maxWidth: pflichten == nil ? .infinity : nil, alignment: .leading)
                }
                if let pf = pflichten {
                    let teile = pf.l.filter { $0.v != nil }
                    Link(destination: URL(string: "planerpunkt://neu/heute")!) {
                        VStack(alignment: .leading, spacing: 7) {
                            HStack(spacing: 4) {
                                Text("Pflichten").font(.system(size: 11, weight: .medium)).foregroundColor(f.blass).lineLimit(1)
                                Spacer(minLength: 0)
                                if teile.isEmpty { Text("frei").font(.system(size: 11)).foregroundColor(f.blass) } else { pflichtZahl(pf, teile, f, 11.5) }
                            }
                            PflichtLinie(teile: teile, f: f)
                        }
                        .padding(.top, 9).padding(.horizontal, 8)
                        .frame(maxWidth: .infinity)
                    }
                }
                widgetKnopf("Termin", "planerpunkt://schnell/termin", f.blau, f)
            }
            .frame(height: 45, alignment: .top)
            Link(destination: URL(string: "planerpunkt://neu/kalender")!) {
                VStack(alignment: .leading, spacing: 0) {
                    ForEach(Array(zeilen().enumerated()), id: \.offset) { zeile($0.element) }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private func kopf(_ name: String, _ knoepfe: [(String, String, Color)]) -> some View {
        HStack(spacing: 6) {
            Text(name).font(outfit(15.5)).foregroundColor(f.schrift).lineLimit(1).layoutPriority(-1)
            Spacer(minLength: 0)
            ForEach(Array(knoepfe.enumerated()), id: \.offset) { widgetKnopf($0.element.0, $0.element.1, $0.element.2, f) }
        }
        .frame(height: 26)
    }

    @ViewBuilder private func zeile(_ z: Zeile) -> some View {
        switch z {
        case .tag(let name):
            Text(name.uppercased()).font(.system(size: 11, weight: .semibold)).foregroundColor(f.blass)
                .frame(height: hTag, alignment: .bottomLeading).padding(.bottom, 2)
        case .termin(let t, let zeit):
            HStack(spacing: 7) {
                RoundedRectangle(cornerRadius: 1.5, style: .continuous).fill(farbeAus(t.f, f.blau)).frame(width: 3, height: 15)
                Text(t.t.isEmpty ? "Ohne Titel" : t.t).font(.system(size: 13, weight: .medium)).foregroundColor(f.schrift).lineLimit(1)
                Spacer(minLength: 4)
                Text(zeit).font(.system(size: 12)).monospacedDigit().foregroundColor(f.blass).lineLimit(1)
            }
            .frame(height: hTermin)
        case .mehr(let n):
            Text("+ \(n) weitere").font(.system(size: 11.5)).foregroundColor(f.blass).frame(height: hMehr, alignment: .leading)
        case .leer(let text):
            Text(text).font(.system(size: 13)).foregroundColor(f.blass).frame(height: 27, alignment: .leading)
        }
    }

    private static let uhr: DateFormatter = { let d = DateFormatter(); d.locale = Locale(identifier: "de_DE"); d.dateFormat = "HH:mm"; return d }()
    private static let wochentag: DateFormatter = { let d = DateFormatter(); d.locale = Locale(identifier: "de_DE"); d.dateFormat = "EEEE"; return d }()

    /// Was in die untere Hälfte passt, in dieser Reihenfolge: je Tag mit Terminen die Überschrift, dann seine Termine (ganztägige zuerst)
    private func zeilen() -> [Zeile] {
        guard let alle = termine else { return [.leer("Öffne Track. und erlaube den Kalender.")] }
        let kalender = Calendar.current, start = kalender.startOfDay(for: jetzt), namen = ["Heute", "Morgen", "Übermorgen"]
        var bloecke: [[Zeile]] = []
        for i in 0..<3 {
            let von = kalender.date(byAdding: .day, value: i, to: start) ?? start, bis = kalender.date(byAdding: .day, value: i + 1, to: start) ?? start
            let a = von.timeIntervalSince1970, b = bis.timeIntervalSince1970, n = jetzt.timeIntervalSince1970
            let heute = alle.filter { $0.s < b && $0.e > a && (i > 0 || $0.g || $0.e > n) }
                .sorted { ($0.g ? 0 : 1, $0.s) < ($1.g ? 0 : 1, $1.s) }
            guard !heute.isEmpty else { continue }
            var block: [Zeile] = i == 0 ? [] : [.tag(namen[i])]
            for t in heute {
                let zeit: String
                if t.g || (t.s <= a && t.e >= b) { zeit = "ganztägig" }
                else if t.s < a { zeit = "bis " + TagAnsicht.uhr.string(from: Date(timeIntervalSince1970: t.e)) }
                else if i == 0 && t.s <= n { zeit = "jetzt" }
                else { zeit = TagAnsicht.uhr.string(from: Date(timeIntervalSince1970: t.s)) }
                block.append(.termin(t, zeit))
            }
            bloecke.append(block)
        }
        if bloecke.isEmpty {
            let letzter = kalender.date(byAdding: .day, value: 2, to: start) ?? start
            return [.leer("Keine Termine bis " + TagAnsicht.wochentag.string(from: letzter))]
        }
        // Zeilen nehmen, solange sie passen; bleibt etwas übrig, zählt die letzte Zeile den Rest. Eine Tagesüberschrift steht nie allein am Ende.
        let flach = bloecke.flatMap { $0 }
        let hoehe = { (z: Zeile) -> CGFloat in
            switch z { case .tag: return self.hTag; case .termin: return self.hTermin; default: return self.hMehr }
        }
        var genommen: [Zeile] = [], summe: CGFloat = 0
        for (i, z) in flach.enumerated() {
            let rest = flach.count - i - 1
            if summe + hoehe(z) + (rest > 0 ? hMehr : 0) > platz && rest > 0 { break }
            if summe + hoehe(z) > platz { break }
            genommen.append(z); summe += hoehe(z)
        }
        if case .tag = genommen.last { genommen.removeLast() }
        let gezeigt = genommen.filter { if case .termin = $0 { return true } else { return false } }.count
        let gesamt = flach.filter { if case .termin = $0 { return true } else { return false } }.count
        if gezeigt < gesamt { genommen.append(.mehr(gesamt - gezeigt)) }
        return genommen
    }
}
