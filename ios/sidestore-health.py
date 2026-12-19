# SideStore mit Health für kostenlose Apple-IDs (7.12.2026): SideSign fragt bei Apple nur Freigaben aus einer festen Liste an,
# HealthKit fehlt darin; ohne Anfrage fehlt Health im Profil und wird beim Signieren gestrichen. Läuft im Ordner von SideStore.
# Nach dem Vorbild von github.com/kenantan32/sidestore-healthkit; HK421J6T7P ist Apples Kennung der Freigabe HealthKit.
import pathlib, sys

def ersetze(pfad, paare):
    f = pathlib.Path(pfad)
    s = f.read_text()
    for alt, neu in paare:
        if s.count(alt) != 1:
            sys.exit(f"Stelle nicht genau einmal gefunden in {pfad}: {alt!r}")
        s = s.replace(alt, neu)
    f.write_text(s)

ersetze("Dependencies/SideSign/Sources/Models/Feature.swift", [
    ("    public init?(entitlement: Entitlement) {\n",
     "    public init?(entitlement: Entitlement) {\n"
     "        if entitlement.rawValue == \"com.apple.developer.healthkit\" { self = .healthKit; return }\n"),
    ('    static let increasedDebuggingMemoryLimit: Feature   = "increasedDebuggingMemoryLimit"\n',
     '    static let increasedDebuggingMemoryLimit: Feature   = "increasedDebuggingMemoryLimit"\n'
     '    static let healthKit: Feature                       = "HK421J6T7P"\n'),
    ("    static let freeFeatures: Set<Feature> = [\n        .appGroups,\n",
     "    static let freeFeatures: Set<Feature> = [\n        .healthKit,\n        .appGroups,\n"),
    ("    static let paidFeatures: Set<Feature> = [\n        .appGroups,\n",
     "    static let paidFeatures: Set<Feature> = [\n        .healthKit,\n        .appGroups,\n"),
])
ersetze("Dependencies/SideSign/Sources/Models/Entitlement.swift", [
    ("    static let freeEntitlements: Set<Entitlement> = [\n        .appGroups,\n",
     "    static let freeEntitlements: Set<Entitlement> = [\n        .appGroups,\n"
     "        \"com.apple.developer.healthkit\",\n        \"com.apple.developer.healthkit.access\",\n"),
])
print("SideSign: HealthKit eingetragen")
