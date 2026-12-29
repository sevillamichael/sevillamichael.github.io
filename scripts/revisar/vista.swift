// vista.swift <file url> <width> <script.js> <runs>: opens the page dark at that width (852/900 tall) in WebKit,
// runs the script once a second, and prints its last result. Page errors are collected in window.__errs.
import Cocoa
import WebKit
let a = CommandLine.arguments
guard a.count == 5 else { print("usage: vista <file url> <width> <script.js> <runs>"); exit(1) }
let url = URL(string: a[1])!, width = CGFloat(Double(a[2])!), js = try! String(contentsOfFile: a[3], encoding: .utf8), runs = Int(a[4]) ?? 1
NSApplication.shared.setActivationPolicy(.accessory)
let cfg = WKWebViewConfiguration()
cfg.userContentController.addUserScript(WKUserScript(source: "window.__errs=[];addEventListener('error',e=>__errs.push((e.message||('file '+(e.target&&(e.target.src||e.target.href))))+' @'+(e.lineno||'')),true);addEventListener('unhandledrejection',e=>__errs.push('rejected '+e.reason));", injectionTime: .atDocumentStart, forMainFrameOnly: true))
let wv = WKWebView(frame: NSRect(x: 0, y: 0, width: width, height: width < 768 ? 852 : 900), configuration: cfg)
let win = NSWindow(contentRect: wv.frame, styleMask: [.borderless], backing: .buffered, defer: false)
win.appearance = NSAppearance(named: .darkAqua); wv.appearance = win.appearance
win.contentView = wv; win.setFrameOrigin(NSPoint(x: -6000, y: 0)); win.orderFrontRegardless()
final class Run: NSObject, WKNavigationDelegate {
  var n = 0
  func webView(_ w: WKWebView, didFinish _: WKNavigation!) { step(w) }
  func step(_ w: WKWebView) {
    DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
      w.evaluateJavaScript(js) { r, e in
        self.n += 1
        if self.n >= runs { print(e.map { "script error: \($0)" } ?? "\(r ?? "")"); exit(0) }
        self.step(w)
      }
    }
  }
}
let run = Run(); wv.navigationDelegate = run
wv.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
DispatchQueue.main.asyncAfter(deadline: .now() + 40) { print("timeout"); exit(1) }
NSApplication.shared.run()
