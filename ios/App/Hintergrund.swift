import ActivityKit
import Foundation
import UIKit
import UserNotifications

/// Start der App und Antworten auf Mitteilungen (ab 2.0). Health verlangt, dass der Beobachter für neue Trainings bei jedem Start gesetzt wird,
/// auch wenn iOS die App nur im Hintergrund weckt; die Knöpfe einer Mitteilung („Zone 2“) kommen hier an, ohne dass die App aufgeht.
final class AppDelegat: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        Mitteilungen.kategorien()
        Gesundheit.shared.beobachten()
        // Server (ab 3.5): Hintergrund-Aktualisierung von iOS anmelden (muss vor dem Ende des Starts sein) und beim Wechsel in den Hintergrund planen
        Hochladen.shared.anmelden()
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { _ in Hochladen.shared.planen() }
        return true
    }

    /// Ist die App offen, zeigt iOS die Mitteilung nicht: Dort fragt die Web-App selbst nach der Art des Laufs (wie ohne diesen Empfänger)
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler fertig: @escaping (UNNotificationPresentationOptions) -> Void) {
        fertig([])
    }

    /// „Zone 2“ oder „Intervall/Schwelle“ in der Mitteilung nach einem Lauf: als Auftrag laufArt vormerken, die Web-App setzt die Art beim nächsten Öffnen.
    /// Ein Tipp auf die Mitteilung selbst öffnet Cardio, dort steht dann die Frage.
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive antwort: UNNotificationResponse, withCompletionHandler fertig: @escaping () -> Void) {
        let info = antwort.notification.request.content.userInfo
        if antwort.notification.request.content.categoryIdentifier == Mitteilungen.laufArt, let h = info["h"] as? String {
            if ["z2", "ll", "tp", "is"].contains(antwort.actionIdentifier) {   // ab 4.2 vier Arten in der Mitteilung (Wettkampf in der App)
                Ablage.vormerken(["art": "laufArt", "h": h, "a": antwort.actionIdentifier])
                NotificationCenter.default.post(name: Halter.eingangDa, object: nil)
            } else if antwort.actionIdentifier == UNNotificationDefaultActionIdentifier {
                Halter.wartend = URL(string: "planerpunkt://neu/cardio")
                NotificationCenter.default.post(name: Halter.eingang, object: nil)
            }
        }
        fertig()
    }
}

/// Live-Aktivität des laufenden Trainings (siehe TrainingAttribute). Es gibt höchstens eine; endet das Training in der App, verschwindet sie sofort.
enum TrainingLive {
    private static func zahl(_ x: Any?) -> Double? { (x as? NSNumber).map { $0.doubleValue }.flatMap { $0.isFinite ? $0 : nil } }

    static func melden(_ inhalt: [String: Any]) {
        guard (inhalt["an"] as? Bool) == true, let start = zahl(inhalt["start"]) else { return ende() }
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        let text = { (k: String) -> String in String(((inhalt[k] as? String) ?? "").prefix(60)) }
        let pause = zahl(inhalt["last"]).flatMap { $0 > 0 ? Date(timeIntervalSince1970: $0 / 1000) : nil }
        let zustand = TrainingAttribute.ContentState(titel: text("titel"), ue: text("ue"), satz: text("satz"), emp: text("emp"), nr: text("nr"),
                                                     start: Date(timeIntervalSince1970: start / 1000), pause: pause)
        // Nach acht Stunden beendet iOS eine Live-Aktivität ohnehin; so lange trainiert niemand
        let inhaltNeu = ActivityContent(state: zustand, staleDate: nil)
        Task {
            let laufend = Activity<TrainingAttribute>.activities
            if let eine = laufend.first {
                await eine.update(inhaltNeu)
                for doppelt in laufend.dropFirst() { await doppelt.end(nil, dismissalPolicy: .immediate) }
            } else {
                _ = try? Activity.request(attributes: TrainingAttribute(), content: inhaltNeu, pushType: nil)
            }
        }
    }

    static func ende() {
        Task { for eine in Activity<TrainingAttribute>.activities { await eine.end(nil, dismissalPolicy: .immediate) } }
    }

    /// Selbsttest: Zahl der laufenden Aktivitäten
    static var anzahl: Int { Activity<TrainingAttribute>.activities.count }
}
