// DraftOverlay — overlay de selección de campeones para League of Legends.
//
// App de barra de menús: espera al cliente de LoL, y cuando entras en
// selección de campeones muestra una ventana transparente, siempre encima y
// que no intercepta clics, con el draft en directo. Solo lee la API local del
// cliente (LCU); no modifica nada.

import Cocoa
import WebKit

let designSize = CGSize(width: 1400, height: 320)
let themes: [(id: String, title: String)] = [
    ("worlds26", "Worlds"),
    ("lck", "LCK"),
    ("lpl", "LPL"),
    ("lec", "LEC"),
    ("lcp", "LCP"),
    ("lcs", "LCS"),
    ("cblol", "CBLOL"),
    ("clasico", "Clásico"),
]
let sizes: [(scale: Double, title: String)] = [(0.55, "Pequeño"), (0.75, "Mediano"), (1.0, "Ancho completo")]

// MARK: - Cliente de la API local de LoL

struct LCUCredentials {
    let port: Int
    let token: String
}

final class LCUClient: NSObject, URLSessionDelegate {
    var creds: LCUCredentials?

    private lazy var session: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 2
        return URLSession(configuration: c, delegate: self, delegateQueue: nil)
    }()

    // El cliente usa un certificado autofirmado; solo lo aceptamos para localhost.
    func urlSession(_ session: URLSession, didReceive challenge: URLAuthenticationChallenge,
                    completionHandler: @escaping (URLSession.AuthChallengeDisposition, URLCredential?) -> Void) {
        if challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust,
           challenge.protectionSpace.host == "127.0.0.1",
           let trust = challenge.protectionSpace.serverTrust {
            completionHandler(.useCredential, URLCredential(trust: trust))
        } else {
            completionHandler(.performDefaultHandling, nil)
        }
    }

    /// Puerto y token salen de los argumentos del proceso del cliente
    /// (o del lockfile si no se pueden leer).
    static func findCredentials() -> LCUCredentials? {
        let p = Process()
        p.executableURL = URL(fileURLWithPath: "/bin/ps")
        p.arguments = ["-axww", "-o", "args="]
        let pipe = Pipe()
        p.standardOutput = pipe
        p.standardError = FileHandle.nullDevice
        if (try? p.run()) != nil {
            let out = String(decoding: pipe.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
            p.waitUntilExit()
            for line in out.split(separator: "\n") where line.contains("LeagueClientUx") {
                let s = String(line)
                if let token = firstMatch(s, #"--remoting-auth-token=([^\s"]+)"#),
                   let port = firstMatch(s, #"--app-port=(\d+)"#).flatMap({ Int($0) }) {
                    return LCUCredentials(port: port, token: token)
                }
            }
        }
        let lockfiles = [
            "/Applications/League of Legends.app/Contents/LoL/lockfile",
            NSHomeDirectory() + "/Applications/League of Legends.app/Contents/LoL/lockfile",
        ]
        for path in lockfiles {
            guard let text = try? String(contentsOfFile: path, encoding: .utf8) else { continue }
            let parts = text.split(separator: ":").map(String.init)
            if parts.count >= 4, let port = Int(parts[2]) {
                return LCUCredentials(port: port, token: parts[3])
            }
        }
        return nil
    }

    private static func firstMatch(_ s: String, _ pattern: String) -> String? {
        guard let re = try? NSRegularExpression(pattern: pattern),
              let m = re.firstMatch(in: s, range: NSRange(s.startIndex..., in: s)),
              let r = Range(m.range(at: 1), in: s) else { return nil }
        return String(s[r])
    }

    func get(_ path: String) async -> (status: Int, data: Data)? {
        guard let creds, let url = URL(string: "https://127.0.0.1:\(creds.port)\(path)") else { return nil }
        var req = URLRequest(url: url)
        let auth = Data("riot:\(creds.token)".utf8).base64EncodedString()
        req.setValue("Basic \(auth)", forHTTPHeaderField: "Authorization")
        req.setValue("application/json", forHTTPHeaderField: "Accept")
        guard let (data, resp) = try? await session.data(for: req),
              let http = resp as? HTTPURLResponse else { return nil }
        return (http.statusCode, data)
    }
}

// MARK: - App

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private var panel: NSPanel!
    private var webView: WKWebView!
    private var statusItem: NSStatusItem!
    private let lcu = LCUClient()
    private let defaults = UserDefaults.standard

    private var pageReady = false
    private var visible = false
    private var demo = false
    private var statusText = "Buscando el cliente de LoL…"
    private var names: [String: String] = [:]
    private var lastSession: Data?

    // Preferencias
    private var theme: String {
        get {
            let saved = defaults.string(forKey: "theme") ?? "worlds26"
            return themes.contains { $0.id == saved } ? saved : "worlds26"
        }
        set { defaults.set(newValue, forKey: "theme") }
    }
    private var atTop: Bool {
        get { defaults.bool(forKey: "atTop") }
        set { defaults.set(newValue, forKey: "atTop") }
    }
    private var scale: Double {
        get { defaults.object(forKey: "scale") as? Double ?? 0.75 }
        set { defaults.set(newValue, forKey: "scale") }
    }
    private func text(_ key: String) -> String { defaults.string(forKey: key) ?? "" }

    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "overlay")
        webView = WKWebView(frame: NSRect(origin: .zero, size: designSize), configuration: config)
        webView.setValue(false, forKey: "drawsBackground")
        webView.navigationDelegate = self

        panel = NSPanel(contentRect: NSRect(origin: .zero, size: designSize),
                        styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.level = .statusBar
        panel.ignoresMouseEvents = true
        panel.hidesOnDeactivate = false
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        panel.contentView = webView

        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let image = NSImage(systemSymbolName: "rectangle.split.3x1.fill", accessibilityDescription: "Draft Overlay") {
            statusItem.button?.image = image
        } else {
            statusItem.button?.title = "Draft"
        }
        rebuildMenu()

        guard let ui = Bundle.main.resourceURL?.appendingPathComponent("ui") else { return }
        webView.loadFileURL(ui.appendingPathComponent("index.html"), allowingReadAccessTo: ui)

        Task { @MainActor in await self.pollLoop() }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        pageReady = true
        pushConfig()
        if CommandLine.arguments.contains("--demo") { toggleDemo() }
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.body as? String == "demoEnded" {
            demo = false
            hideOverlay()
            rebuildMenu()
        }
    }

    // MARK: Sondeo del cliente

    @MainActor
    private func pollLoop() async {
        while true {
            if demo {
                await pause(0.5)
                continue
            }
            if lcu.creds == nil {
                lcu.creds = LCUClient.findCredentials()
                if lcu.creds == nil {
                    setStatus("Buscando el cliente de LoL…")
                    hideOverlay()
                    await pause(3)
                    continue
                }
            }
            guard let phaseResp = await lcu.get("/lol-gameflow/v1/gameflow-phase") else {
                lcu.creds = nil
                await pause(2)
                continue
            }
            let phase = String(decoding: phaseResp.data, as: UTF8.self)
                .trimmingCharacters(in: CharacterSet(charactersIn: "\" \n"))
            if phaseResp.status == 200, phase == "ChampSelect" {
                setStatus("En selección de campeones")
                if let s = await lcu.get("/lol-champ-select/v1/session"), s.status == 200, !demo {
                    await resolveNames(in: s.data)
                    if s.data != lastSession {
                        lastSession = s.data
                        pushSession(s.data)
                    }
                    showOverlay()
                }
                await pause(0.25)
            } else {
                setStatus(phaseResp.status == 200 ? "Cliente conectado · esperando selección" : "Cliente arrancando…")
                hideOverlay()
                await pause(1)
            }
        }
    }

    private func pause(_ seconds: Double) async {
        try? await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000))
    }

    /// Busca los nombres de invocador que el cliente permita ver (en soloQ van ocultos).
    @MainActor
    private func resolveNames(in data: Data) async {
        guard let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
        let members = ((obj["myTeam"] as? [[String: Any]]) ?? []) + ((obj["theirTeam"] as? [[String: Any]]) ?? [])
        for m in members {
            guard let id = (m["summonerId"] as? NSNumber)?.int64Value, id > 0 else { continue }
            let key = String(id)
            if names[key] != nil { continue }
            names[key] = ""
            if let r = await lcu.get("/lol-summoner/v1/summoners/\(id)"), r.status == 200,
               let s = try? JSONSerialization.jsonObject(with: r.data) as? [String: Any] {
                let name = (s["gameName"] as? String) ?? (s["displayName"] as? String) ?? ""
                names[key] = name
                if !name.isEmpty { lastSession = nil }
            }
        }
    }

    // MARK: Puente con la página

    private func js(_ code: String) {
        guard pageReady else { return }
        webView.evaluateJavaScript(code, completionHandler: nil)
    }

    private func jsonString(_ value: Any) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: value) else { return "{}" }
        return String(decoding: d, as: UTF8.self)
    }

    private func pushSession(_ data: Data) {
        let known = names.filter { !$0.value.isEmpty }
        js("window.DraftOverlay.update(\(String(decoding: data, as: UTF8.self)), \(jsonString(known)))")
    }

    private func pushConfig() {
        js("window.DraftOverlay.setConfig(\(jsonString(["theme": theme, "blueName": text("blueName"), "redName": text("redName"), "blueCoach": text("blueCoach"), "redCoach": text("redCoach")])))")
    }

    // MARK: Ventana

    private func layout() {
        guard let screen = NSScreen.main ?? NSScreen.screens.first else { return }
        let area = screen.visibleFrame
        let width = (area.width * scale).rounded()
        let height = (width * designSize.height / designSize.width).rounded()
        let x = area.minX + ((area.width - width) / 2).rounded()
        let y = atTop ? area.maxY - height : area.minY
        panel.setFrame(NSRect(x: x, y: y, width: width, height: height), display: true)
    }

    private func showOverlay() {
        if visible { return }
        visible = true
        layout()
        panel.orderFrontRegardless()
    }

    private func hideOverlay() {
        if !visible { return }
        visible = false
        lastSession = nil
        names.removeAll()
        js("window.DraftDemo.stop(); window.DraftOverlay.reset()")
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.45) { [weak self] in
            guard let self, !self.visible else { return }
            self.panel.orderOut(nil)
        }
    }

    // MARK: Menú

    private func setStatus(_ s: String) {
        if s == statusText { return }
        statusText = s
        rebuildMenu()
    }

    private func item(_ title: String, _ action: Selector?, on: Bool = false, tag: Int = 0) -> NSMenuItem {
        let i = NSMenuItem(title: title, action: action, keyEquivalent: "")
        i.target = self
        i.state = on ? .on : .off
        i.tag = tag
        return i
    }

    private func rebuildMenu() {
        let menu = NSMenu()
        menu.addItem(item(demo ? "Demo en marcha" : statusText, nil))
        menu.addItem(.separator())
        menu.addItem(item(demo ? "Parar demo" : "Ver demo", #selector(toggleDemo)))
        menu.addItem(.separator())

        let themeMenu = NSMenu()
        for (n, t) in themes.enumerated() {
            themeMenu.addItem(item(t.title, #selector(pickTheme(_:)), on: t.id == theme, tag: n))
        }
        let themeItem = item("Tema", nil)
        themeItem.submenu = themeMenu
        menu.addItem(themeItem)
        menu.addItem(item("Equipos y coaches…", #selector(editNames)))
        menu.addItem(.separator())

        let posMenu = NSMenu()
        posMenu.addItem(item("Abajo", #selector(pickPosition(_:)), on: !atTop, tag: 0))
        posMenu.addItem(item("Arriba", #selector(pickPosition(_:)), on: atTop, tag: 1))
        let posItem = item("Posición", nil)
        posItem.submenu = posMenu
        menu.addItem(posItem)

        let sizeMenu = NSMenu()
        for (n, s) in sizes.enumerated() {
            sizeMenu.addItem(item(s.title, #selector(pickSize(_:)), on: abs(s.scale - scale) < 0.01, tag: n))
        }
        let sizeItem = item("Tamaño", nil)
        sizeItem.submenu = sizeMenu
        menu.addItem(sizeItem)

        menu.addItem(.separator())
        menu.addItem(item("Salir", #selector(quit)))
        statusItem.menu = menu
    }

    @objc private func toggleDemo() {
        if demo {
            demo = false
            hideOverlay()
        } else {
            demo = true
            lastSession = nil
            showOverlay()
            js("window.DraftDemo.start(false)")
        }
        rebuildMenu()
    }

    @objc private func pickTheme(_ sender: NSMenuItem) {
        theme = themes[sender.tag].id
        pushConfig()
        rebuildMenu()
    }

    @objc private func pickPosition(_ sender: NSMenuItem) {
        atTop = sender.tag == 1
        if visible { layout() }
        rebuildMenu()
    }

    @objc private func pickSize(_ sender: NSMenuItem) {
        scale = sizes[sender.tag].scale
        if visible { layout() }
        rebuildMenu()
    }

    @objc private func editNames() {
        let keys = ["blueName", "blueCoach", "redName", "redCoach"]
        let labels = ["Equipo azul", "Coach azul", "Equipo rojo", "Coach rojo"]
        let fields = keys.map { key -> NSTextField in
            let f = NSTextField(string: text(key))
            f.widthAnchor.constraint(equalToConstant: 200).isActive = true
            return f
        }
        fields[0].placeholderString = "AZUL"
        fields[2].placeholderString = "ROJO"
        let grid = NSGridView(views: zip(labels, fields).map { [NSTextField(labelWithString: $0), $1] })
        grid.column(at: 0).xPlacement = .trailing
        grid.rowAlignment = .firstBaseline
        grid.frame = NSRect(origin: .zero, size: grid.fittingSize)

        let alert = NSAlert()
        alert.messageText = "Equipos y coaches"
        alert.informativeText = "Deja un campo vacío para ocultarlo."
        alert.accessoryView = grid
        alert.addButton(withTitle: "Guardar")
        alert.addButton(withTitle: "Cancelar")
        alert.window.initialFirstResponder = fields[0]
        NSApp.activate(ignoringOtherApps: true)
        if alert.runModal() == .alertFirstButtonReturn {
            for (key, field) in zip(keys, fields) {
                defaults.set(field.stringValue.trimmingCharacters(in: .whitespaces), forKey: key)
            }
            pushConfig()
        }
    }

    @objc private func quit() {
        NSApp.terminate(nil)
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
