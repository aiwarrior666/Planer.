import Foundation
import SwiftUI
import UserNotifications

/// Das Profil, mit dem die App signiert wurde (liegt bei Installationen über AltStore in der App). Daraus: wann sie abläuft und was freigegeben ist.
enum Profil {
    static let inhalt: [String: Any]? = {
        guard let ort = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"), let daten = try? Data(contentsOf: ort),
              let text = String(data: daten, encoding: .isoLatin1), let anfang = text.range(of: "<?xml"), let ende = text.range(of: "</plist>") else { return nil }
        let liste = try? PropertyListSerialization.propertyList(from: Data(text[anfang.lowerBound..<ende.upperBound].utf8), options: [], format: nil)
        return liste as? [String: Any]
    }()

    static var ablauf: Date? { inhalt?["ExpirationDate"] as? Date }
    /// Mit AltStore installiert (es schreibt seine Schlüssel in die Info.plist), sonst mit Xcode vom Mac (ios/mac.sh) oder über das Entwickler-Konto
    static var ueberAltStore: Bool { Bundle.main.object(forInfoDictionaryKey: "ALTDeviceID") != nil || Bundle.main.object(forInfoDictionaryKey: "ALTAppGroups") != nil }
    static func darf(_ recht: String) -> Bool { (inhalt?["Entitlements"] as? [String: Any])?[recht] != nil }
}

/// Lokale Mitteilungen: Sicherung fällig, App läuft ab (beide ohne Ton). „Pause vorbei“ gab es in 1.0 und 1.1 und wieder ab 3.6 (Pausen-Timer, wählbar in Einstellungen → Gym), mit Ton.
enum Mitteilungen {
    struct Termin {
        let id: String
        let wann: Date
        let titel: String
        let text: String
    }

    /// Reine Rechnung (der Selbsttest prüft sie):
    /// Sicherung: am Tag der Fälligkeit um 18 Uhr, danach alle drei Tage wieder, höchstens fünf im Voraus. Wird gesichert, plant die App neu.
    /// Fällig heißt: Seit sieben Tagen liegt keine Sicherung außerhalb der App. Legt die App von selbst eine Kopie in einen gewählten Ordner,
    /// schickt die Web-App keinen Tag (leer), und es gibt keine Mitteilung. Was zu tun ist (Ordner wählen oder von Hand sichern), steht auf Heute.
    /// Ablauf: einen Tag bevor die App abläuft. Mit kostenloser Apple-ID geht Erneuern erst nach dem Ablauf (5.12.); er erneuert von Hand, ohne Aufgabe am Mac.
    static func plan(sicherung: String, ablauf: Date?, jetzt: Date = Date()) -> [Termin] {
        var liste: [Termin] = []
        let kalender = Calendar.current
        if let tag = Ablage.datum(sicherung), let erste = kalender.date(bySettingHour: 18, minute: 0, second: 0, of: tag) {
            var k = 0
            while liste.count < 5 && k < 400 {
                if let wann = kalender.date(byAdding: .day, value: 3 * k, to: erste), wann > jetzt {
                    liste.append(Termin(id: "sicherung-\(liste.count)", wann: wann, titel: "Sicherung fällig", text: "Seit einer Woche gibt es keine neue Sicherung außerhalb der App. Öffne Track.: Auf Heute steht, was zu tun ist."))
                }
                k += 1
            }
        }
        if let ablauf = ablauf, let wann = kalender.date(byAdding: .hour, value: -24, to: ablauf), wann > jetzt {
            liste.append(Termin(id: "ablauf", wann: wann, titel: "Track. läuft morgen ab", text: Profil.ueberAltStore
                ? "Öffne SideStore (LocalDevVPN an) und tippe auf „Refresh All“."
                : "Erneuern geht erst nach dem Ablauf: dann am Mac im Terminal bash ~/GitHub/Track./ios/mac.sh"))
        }
        return liste
    }

    /// Nach einem Lauf aus Health (ab 2.0): Mitteilung mit den Knöpfen für die Art des Laufs, wie die Frage in der App (LART in der Web-App)
    static let laufArt = "lauf"
    static func kategorien() {
        // ab 4.2 (Cardio neu, fünf Arten): vier Knöpfe, mehr zeigt iOS nicht; „Wettkampf“ wählt er in der App
        let knoepfe = [("z2", "Zone 2"), ("ll", "Langer Lauf"), ("tp", "Tempo"), ("is", "Intervall")].map { UNNotificationAction(identifier: $0.0, title: $0.1, options: []) }
        UNUserNotificationCenter.current().setNotificationCategories([UNNotificationCategory(identifier: laufArt, actions: knoepfe, intentIdentifiers: [], options: [])])
    }

    /// Kennungen, die beim Neuplanen gestrichen werden: die des Plans und eine noch geplante „Pause vorbei“ aus 1.0 oder 1.1
    static let planKennungen = (0..<5).map { "sicherung-\($0)" } + ["ablauf", "pause"]

    /// Pausen-Timer (ab 3.6, v241, sein Wunsch 9.12.): „Pause vorbei“ in sek Sekunden, mit Ton; ersetzt eine geplante, sek 0 streicht sie.
    /// Eigene Kennung, weil planen() die alte Kennung „pause“ aus 1.0 und 1.1 streicht. Die Nummer sorgt dafür, dass nur der jüngste Auftrag plant
    /// (die Erlaubnis antwortet später; ein Streichen danach darf nicht von einem älteren Planen überholt werden).
    static let pauseKennung = "pausenzeit"
    private final class Nummer: @unchecked Sendable { private let schloss = NSLock(); private var n = 0
        func neu() -> Int { schloss.lock(); defer { schloss.unlock() }; n += 1; return n }
        func ist(_ k: Int) -> Bool { schloss.lock(); defer { schloss.unlock() }; return n == k } }
    private static let pauseNummer = Nummer()
    static func pause(sek: Double, text: String) {
        let zentrale = UNUserNotificationCenter.current(), nr = pauseNummer.neu()
        zentrale.removePendingNotificationRequests(withIdentifiers: [pauseKennung])
        guard sek >= 1 else { return }
        zentrale.requestAuthorization(options: [.alert, .sound]) { erlaubt, _ in
            guard erlaubt, pauseNummer.ist(nr) else { return }
            let inhalt = UNMutableNotificationContent()
            inhalt.title = "Pause vorbei"
            inhalt.body = text
            inhalt.sound = .default
            zentrale.add(UNNotificationRequest(identifier: pauseKennung, content: inhalt, trigger: UNTimeIntervalNotificationTrigger(timeInterval: sek, repeats: false)))
        }
    }

    /// Fragt beim ersten Mal nach der Erlaubnis und ersetzt die geplanten Mitteilungen des Plans durch den neuen Plan.
    static func planen(sicherung: String, ablauf: Date?) {
        let zentrale = UNUserNotificationCenter.current()
        zentrale.requestAuthorization(options: [.alert]) { erlaubt, _ in
            zentrale.removePendingNotificationRequests(withIdentifiers: planKennungen)
            guard erlaubt else { return }
            for termin in plan(sicherung: sicherung, ablauf: ablauf) {
                let inhalt = UNMutableNotificationContent()
                inhalt.title = termin.titel
                inhalt.body = termin.text
                let zeit = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: termin.wann)
                zentrale.add(UNNotificationRequest(identifier: termin.id, content: inhalt, trigger: UNCalendarNotificationTrigger(dateMatching: zeit, repeats: false)))
            }
        }
    }
}

/// Nur für das Bild aus dem Simulator (Start mit „-widgetbild“): zeigt den Inhalt des Widgets in den Größen des iPhones, dunkel und hell
/// Bild des großen Widgets „Notizen & Kalender“ (ab 1.4) mit Beispielen, dunkel und hell (Start mit „-tagbild“). Die Uhr steht für die Termine auf 10 Uhr.
struct TagVorschau: View {
    var body: some View {
        let dunkel = Farben(dunkel: true), hell = Farben(dunkel: false), stand = Stand.beispiel
        let jetzt = Calendar.current.startOfDay(for: Date()).addingTimeInterval(10 * 3600), termine = Tagesblick.beispiel(jetzt)
        ZStack {
            LinearGradient(colors: [Color(0x27324A), Color(0x0B0D14)], startPoint: .top, endPoint: .bottom).ignoresSafeArea()
            VStack(spacing: 14) {
                kachel(TagAnsicht(notizen: stand.nz ?? [], termine: termine, jetzt: jetzt, f: dunkel, pflichten: stand.pf), dunkel)
                kachel(TagAnsicht(notizen: Array((stand.nz ?? []).prefix(2)), termine: [], jetzt: jetzt, f: hell), hell)
            }
        }
    }

    private func kachel<Inhalt: View>(_ inhalt: Inhalt, _ f: Farben) -> some View {
        inhalt.padding(16).frame(width: 338, height: 354).background(WidgetGrund(f: f)).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
    }
}

/// Bild des Sperrbildschirms (ab 2.0, Start mit „-sperrbild“): das laufende Training als Live-Aktivität und die kleinen Widgets, wie iOS sie ungefähr zeichnet
struct SperrVorschau: View {
    var body: some View {
        let dunkel = Farben(dunkel: true), stand = Stand.beispiel, jetzt = Date()
        let z = TrainingAttribute.ContentState(titel: "Torso A", ue: "Bankdrücken", satz: "Satz 2 von 3", emp: "85 kg × 8", nr: "Übung 1 von 6",
                                               start: jetzt.addingTimeInterval(-1512), pause: jetzt.addingTimeInterval(-83))
        let termine = [WidgetTermin(t: "Zahnarzt", s: jetzt.addingTimeInterval(5400).timeIntervalSince1970, e: jetzt.addingTimeInterval(9000).timeIntervalSince1970, g: false, f: "#FF453A")]
        ZStack {
            LinearGradient(colors: [Color(0x27324A), Color(0x0B0D14)], startPoint: .top, endPoint: .bottom).ignoresSafeArea()
            VStack(spacing: 14) {
                TerminSperr(termine: termine, jetzt: jetzt, zeile: true).font(.system(size: 15, weight: .medium)).foregroundColor(.white.opacity(0.8))
                Text(jetzt, style: .time).font(.system(size: 86, weight: .semibold)).foregroundColor(.white.opacity(0.9))
                HStack(spacing: 10) {
                    NotizenSperr(notizen: stand.nz ?? [], zahl: 10, rund: true).frame(width: 64, height: 64)
                    TerminSperr(termine: termine, jetzt: jetzt, zeile: false).frame(width: 150, height: 64)
                    UeberblickSperr(zahlen: stand.zahlen ?? []).frame(width: 120, height: 64)
                }
                .foregroundColor(.white).environment(\.colorScheme, .dark)
                Spacer().frame(height: 120)
                TrainingAnsicht(z: z, f: dunkel).background(Color.black.opacity(0.78)).clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous)).padding(.horizontal, 12)
                Spacer()
            }
            .padding(.top, 60)
        }
    }
}

struct WidgetVorschau: View {
    var body: some View {
        let dunkel = Farben(dunkel: true), hell = Farben(dunkel: false), stand = Stand.beispiel
        ZStack {
            LinearGradient(colors: [Color(0x27324A), Color(0x0B0D14)], startPoint: .top, endPoint: .bottom).ignoresSafeArea()
            VStack(spacing: 12) {
                kachel(NotizenAnsicht(notizen: stand.nz ?? [], zeilen: 3, knoepfe: true, f: dunkel), dunkel, 338)
                HStack(spacing: 22) { kachel(NotizenAnsicht(notizen: stand.nz ?? [], zeilen: 3, knoepfe: false, f: dunkel), dunkel, 158); kachel(NotizenAnsicht(notizen: stand.nz ?? [], zeilen: 3, knoepfe: false, f: hell), hell, 158) }
                HStack(spacing: 22) { kachel(UeberblickAnsicht(zahlen: stand.zahlen ?? [], klein: true, f: dunkel), dunkel, 158); kachel(UeberblickAnsicht(zahlen: stand.zahlen ?? [], klein: true, f: hell), hell, 158) }
                HStack(spacing: 22) { kachel(PflichtenAnsicht(stand: stand, jetzt: Date(), f: dunkel), dunkel, 158); kachel(PflichtenAnsicht(stand: stand, jetzt: Date(), f: hell), hell, 158) }   // ab 3.1
                kachel(UeberblickAnsicht(zahlen: stand.zahlen ?? [], klein: false, f: dunkel), dunkel, 338)
            }
        }
    }

    private func kachel<Inhalt: View>(_ inhalt: Inhalt, _ f: Farben, _ breite: CGFloat) -> some View {
        inhalt.padding(16).frame(width: breite, height: 158).background(WidgetGrund(f: f)).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
    }
}
