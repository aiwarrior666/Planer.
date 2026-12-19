# Darstellungs-Durchgang in WebKit (kein Test, v287): dieselben Zustände wie lauf.js, gezeichnet und gemessen mit WebKitGTK (Einrichten: Kopf von tests/webkit.py). Die Seite hält sich für die iPhone-App.
# AUS=<ordner> GDK_SCALE=1 WEBKIT_DISABLE_COMPOSITING_MODE=1 WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS=1 xvfb-run -a -s "-screen 0 1600x2800x24" /usr/bin/python3.12 tests/pruefen/wk.py <hell 0|1> <breite> <zustaende.json> [von] [bis]
# → AUS/bilder/wk-<cfg>/NNN-a.png, AUS/funde-wk-<cfg>.json
import sys, json, os, subprocess
import gi
gi.require_version('Gtk','3.0'); gi.require_version('WebKit2','4.1')
from gi.repository import Gtk, WebKit2, GLib
hell, breite, zdatei = sys.argv[1] == '1', int(sys.argv[2]), sys.argv[3]
ORT = os.path.dirname(os.path.abspath(__file__)); HIER = os.path.abspath(os.environ.get('AUS', '.'))
zust = json.load(open(zdatei if os.path.isabs(zdatei) else os.path.join(os.path.abspath(os.environ.get('AUS', '.')), zdatei)))
von = int(sys.argv[4]) if len(sys.argv) > 4 else 0; bis = int(sys.argv[5]) if len(sys.argv) > 5 else len(zust)
leer = 'leer' in zdatei
cfg = 'wk-' + ('hell' if hell else 'dunkel') + '-' + str(breite) + ('-leer' if leer else '')
aus = os.path.join(HIER, 'bilder', cfg); os.makedirs(aus, exist_ok=True)
daten = 'null' if leer else subprocess.run(['node', '-e', "const d=require('./daten');process.stdout.write(JSON.stringify(d.voll()))"], cwd=ORT, capture_output=True, text=True).stdout
term = subprocess.run(['node', '-e', "const d=require('./daten');process.stdout.write(JSON.stringify(d.termine()))"], cwd=ORT, capture_output=True, text=True).stdout
auditjs = subprocess.run(['node', '-e', "process.stdout.write(require('./audit').toString())"], cwd=ORT, capture_output=True, text=True).stdout
Gtk.Settings.get_default().set_property('gtk-application-prefer-dark-theme', not hell)
win = Gtk.OffscreenWindow(); win.set_default_size(breite, 844)
ctx = WebKit2.WebContext.new_ephemeral()
ucm = WebKit2.UserContentManager(); ucm.register_script_message_handler('track')
view = WebKit2.WebView(web_context=ctx, user_content_manager=ucm); win.add(view); win.show_all()
erg = []; st = {'i': von, 'phase': 'laden', 'k': 0, 'funde': [], 'teil': 0}
def js(code, dann=None):
    def fertig(v, res):
        r = None
        try:
            val = v.evaluate_javascript_finish(res); r = val.to_string() if val else None
        except Exception as e: r = 'FEHLER ' + str(e)
        if dann: dann(r)
    view.evaluate_javascript(code, -1, None, None, None, fertig)
def spaeter(ms, f): GLib.timeout_add(ms, lambda: (f(), False)[1])
def knips(name, dann):
    def fertig(v, res):
        try: v.get_snapshot_finish(res).write_to_png(os.path.join(aus, name))
        except Exception as e: print('Bildfehler', name, e)
        dann()
    view.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, WebKit2.SnapshotOptions.NONE, None, fertig)
def naechster():
    z = zust[st['i']]; erg.append({'nr': '%03d' % st['i'], 'name': ' › '.join(z['name']), 'funde': st['funde']})
    st['i'] += 1; st['funde'] = []
    if st['i'] >= bis: ende()
    else: beginne()
def ende():
    json.dump(erg, open(os.path.join(HIER, 'funde-' + cfg + ('-%d' % von if von else '') + '.json'), 'w'), ensure_ascii=False, indent=1); print(cfg, 'fertig', len(erg)); Gtk.main_quit()
def beginne():
    st['phase'] = 'reload'
    js("localStorage.clear();" + ("" if leer else "localStorage.setItem('takt.v1', JSON.stringify(%s));" % daten) + "location.reload(); ''")
def nachladen():
    js("window.TrackHuelle && window.TrackHuelle.info({ app: '4.1', kalender: 'an', health: 'an' });" + ("" if leer else "window.TrackHuelle && window.TrackHuelle.termine(%s);" % term) + "''", lambda r: spaeter(300, lambda: klick(0)))
def klick(k):
    p = zust[st['i']]['pfad']
    if k >= len(p): spaeter(250, lambda: messen(0)); return
    js("(function(){var e=document.querySelector(%s); if(!e) return 'fehlt'; e.click(); return 'ok';})()" % json.dumps(p[k]), lambda r: (st['funde'].append({'t': 'nicht-erreicht', 'd': p[k]}) if r != 'ok' else None, spaeter(260, lambda: klick(k + 1)))[1])
SCROLL = """(function(n){var top=(() => { const o = [...document.querySelectorAll('dialog[open]:not(.zu)')]; if (o.length < 2) return o[0]; for (const [x, y] of [[0.5, 0.94], [0.5, 0.5], [0.5, 0.2]]) { const e = document.elementFromPoint(innerWidth * x, innerHeight * y), d = e && e.closest('dialog'); if (d) return d; } return o[o.length - 1]; })(); var r=top||document.querySelector('#scroll');
 var l=[r].concat([].slice.call(r.querySelectorAll('*'))).filter(function(e){var c=getComputedStyle(e);return (c.overflowY==='auto'||c.overflowY==='scroll')&&e.scrollHeight>e.clientHeight+4&&e.clientHeight>80;});
 if(!l.length) return '0'; if(n){l.forEach(function(e){e.scrollTop=e.scrollHeight;});} return String(l.length);})(%d)"""
def messen(teil):
    def nach_scroll(r):
        hat = r not in (None, '0') and not str(r).startswith('FEHLER')
        if teil == 1 and not hat: naechster(); return
        def nach_audit(a):
            try:
                for f in json.loads(a): f['pos'] = 'unten' if teil else 'oben'; st['funde'].append(f)
            except Exception as e: st['funde'].append({'t': 'audit-fehler', 'd': str(a)[:200]})
            knips('%03d-%s.png' % (st['i'], 'b' if teil else 'a'), lambda: naechster() if teil == 1 else messen(1))
        spaeter(200, lambda: js("JSON.stringify((" + auditjs + ")({verdeckt:%s}))" % ('true' if (teil == 1 or not hat) else 'false'), nach_audit))
    js(SCROLL % teil, nach_scroll)
def geladen(v, ev):
    if ev != WebKit2.LoadEvent.FINISHED: return
    if st['phase'] == 'laden': beginne()
    elif st['phase'] == 'reload': st['phase'] = 'bereit'; spaeter(250, nachladen)
view.connect('load-changed', geladen)
view.load_uri('file://' + os.path.join(os.path.dirname(os.path.dirname(ORT)), 'index.html'))
GLib.timeout_add(1000 * 60 * 40, ende)
Gtk.main()
