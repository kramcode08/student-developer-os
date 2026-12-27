import AppKit
import WebKit
import UniformTypeIdentifiers

// This handler serves only packaged assets. It never binds to a port.
final class Assets: NSObject, WKURLSchemeHandler {
    let directory = Bundle.main.resourceURL!.appendingPathComponent("Web")
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "app" else {
            task.didFailWithError(URLError(.badURL)); return
        }
        let file = directory.appendingPathComponent(url.path).standardizedFileURL
        let mime = ["html":"text/html", "js":"text/javascript", "css":"text/css",
                    "svg":"image/svg+xml", "woff2":"font/woff2"]
        guard file.path.hasPrefix(directory.path + "/"), let type = mime[file.pathExtension],
              let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist)); return
        }
        task.didReceive(URLResponse(url: url, mimeType: type, expectedContentLength: data.count,
                                    textEncodingName: type.hasPrefix("text/") ? "UTF-8" : nil))
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    var window: NSWindow!
    var view: WKWebView!
    let name = "Student Developer OS"
    let root = URL(string:"studentos://app/index.html")!
    let store = WorkspaceStore(folder: FileManager.default.urls(for: .applicationSupportDirectory,
                     in: .userDomainMask).first!.appendingPathComponent(
                        Bundle.main.object(forInfoDictionaryKey: "CFBundleName") as! String))
    func applicationDidFinishLaunching(_ notification: Notification) {
        installMenus()
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.setURLSchemeHandler(Assets(), forURLScheme: "studentos")
        config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "workspace")
        view = WKWebView(frame:.zero, configuration:config)
        view.navigationDelegate = self
        view.underPageBackgroundColor = NSColor(white:0.065, alpha:1)
        let screen = NSScreen.main?.visibleFrame.size ?? NSSize(width:1300,height:850)
        let frame = NSRect(x:0,y:0,width:min(1430,screen.width * 0.94),height:min(970,screen.height * 0.9))
        window = NSWindow(contentRect:frame,styleMask:[.titled,.closable,.resizable,.miniaturizable],
                          backing:.buffered, defer:false)
        window.title = name
        window.contentMinSize = NSSize(width: 390, height: 450)
        window.contentView = view
        window.isReleasedWhenClosed = false
        window.center()
        window.setFrameAutosaveName("Workspace")
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(view)
        view.load(URLRequest(url:root))
        NSApp.activate(ignoringOtherApps:true)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication) -> Bool { true }
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows flag:Bool) -> Bool {
        window?.makeKeyAndOrderFront(nil)
        return true
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.load(URLRequest(url: root))
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if url.scheme == root.scheme && url.host == root.host && url.path == root.path {
            decisionHandler(.allow); return
        }
        if action.navigationType == .linkActivated && ["http","https"].contains(url.scheme ?? "") {
            NSWorkspace.shared.open(url)
        }
        decisionHandler(.cancel)
    }
    func userContentController(_ userContentController: WKUserContentController,
                  didReceive message: WKScriptMessage, replyHandler reply: @escaping (Any?,String?) -> Void) {
        guard message.frameInfo.isMainFrame, let url = message.frameInfo.request.url,
              url.scheme == root.scheme, url.host == root.host, url.path == root.path,
              let body = message.body as? [String:Any], let command = body["command"] as? String else {
            reply(nil,"Unrecognized request"); return
        }
        do {
            switch command {
            case "load": reply(try store.load() as Any? ?? NSNull(),nil)
            case "save":
                guard let text = body["value"] as? String else { throw WorkspaceStore.StoreError.invalid }
                try store.save(text)
                reply("saved",nil)
            case "reveal":
                NSWorkspace.shared.open(store.folder)
                reply("opened",nil)
            case "export":
                guard let text = body["value"] as? String else { throw WorkspaceStore.StoreError.invalid }
                let file = try store.export(text)
                NSWorkspace.shared.activateFileViewerSelecting([file])
                reply("saved",nil)
            case "list":
                let bytes = try JSONEncoder().encode(store.recoveryFiles())
                reply(String(decoding:bytes,as:UTF8.self),nil)
            case "recovery":
                guard let name = body["value"] as? String else { throw WorkspaceStore.StoreError.invalid }
                reply(try store.recovery(name),nil)
            case "import":
                let panel = NSOpenPanel()
                panel.allowedContentTypes = [.json]
                panel.allowsMultipleSelection = false
                panel.beginSheetModal(for:window) { response in
                    guard response == .OK, let file = panel.url else { reply(NSNull(),nil); return }
                    do { reply(try String(contentsOf:file,encoding:.utf8),nil) }
                    catch { reply(nil,error.localizedDescription) }
                }
            default: reply(nil,"Unknown command")
            }
        } catch { reply(nil,error.localizedDescription) }
    }

    func installMenus() {
        let bar = NSMenu()
        NSApp.mainMenu = bar
        func menu(_ title:String) -> NSMenu {
            let item = NSMenuItem()
            let m = NSMenu(title:title)
            item.submenu = m
            bar.addItem(item)
            return m
        }
        let app = menu(name)
        app.addItem(withTitle:"About "+name,action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)),keyEquivalent:"")
        app.addItem(.separator())
        app.addItem(withTitle:"Hide "+name,action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        app.addItem(withTitle:"Quit "+name,action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let file = menu("File")
        file.addItem(withTitle:"Close Window",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        let edit = menu("Edit")
        for (label,selector,key) in [("Undo","undo:","z"),("Redo","redo:","Z"),("Cut","cut:","x"),
                                     ("Copy","copy:","c"),("Paste","paste:","v"),("Select All","selectAll:","a")] {
            edit.addItem(withTitle:label,action:NSSelectorFromString(selector),keyEquivalent:key)
        }
        let win = menu("Window")
        win.addItem(withTitle:"Minimize",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        win.addItem(withTitle:"Zoom",action:#selector(NSWindow.performZoom(_:)),keyEquivalent:"")
        NSApp.windowsMenu = win
    }
}

let application = NSApplication.shared
let delegate = App()
application.setActivationPolicy(.regular)
application.delegate = delegate
application.run()
