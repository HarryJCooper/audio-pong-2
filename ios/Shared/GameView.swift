import SwiftUI
import WebKit
import AVFoundation
import os

private let log = Logger(subsystem: Bundle.main.bundleIdentifier ?? "pitchblack", category: "game")

/// Shows the bundled web game. Nothing is loaded from the network.
struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let c = WKWebViewConfiguration()
        // Diagnostic launches exercise actual gameplay in an isolated store.
        // A stopped test must not replace the player’s campaign or preferences.
        if SelfTest.transitionPerf || SelfTest.phoneCheck { c.websiteDataStore = .nonPersistent() }
        c.setURLSchemeHandler(BundleFiles(), forURLScheme: "pitchblack")
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        // The Claude share button only works on the Claude link.
        let js = """
        (()=>{const send=(k,m)=>{try{webkit.messageHandlers.log.postMessage(k+': '+m)}catch(e){}};
        addEventListener('error',e=>send('error',(e.message||'load failed')+' '+(e.filename||e.target?.src||'')+':'+(e.lineno||'')),true);
        addEventListener('unhandledrejection',e=>send('rejection',String(e.reason?.stack||e.reason)));
        for(const k of ['error','warn']){const f=console[k];console[k]=(...a)=>{send(k,a.map(String).join(' '));f.apply(console,a)}}
        // iOS can stop a game's audio clock while still calling it running, for example a moment after going back to the title.
        // Everything then waits for ever in silence. Suspending and resuming starts it again, so do that when it happens.
        const Real=window.AudioContext||window.webkitAudioContext,live=[];
        if(Real){const Watched=new Proxy(Real,{construct(T,a){const c=Reflect.construct(T,a),o={c,t:-1,at:performance.now(),stop:false};
            const s=c.suspend.bind(c),r=c.resume.bind(c);c.suspend=()=>{o.stop=true;return s();};c.resume=()=>{o.stop=false;o.at=performance.now();return r();};o.again=()=>s().then(()=>{if(!o.stop)return r();});live.push(o);return c;}});
          for(const k of ['AudioContext','webkitAudioContext'])if(window[k])window[k]=Watched;
          setInterval(()=>{const now=performance.now();for(const o of live){const t=o.c.currentTime;
            if(o.c.state!=='running'||o.stop||document.hidden||t!==o.t){o.t=t;o.at=now;continue;}
            if(now-o.at>900){o.at=now+2000;window.__stalls=(window.__stalls||0)+1;send('audio clock stopped, starting it again',t);o.again().catch(()=>{});}}},300);}
        addEventListener('DOMContentLoaded',()=>document.querySelectorAll('claude-share').forEach(e=>e.remove()));})();
        """
        c.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        c.userContentController.add(context.coordinator, name: "log")
        c.userContentController.add(context.coordinator, name: "playing")
        let v = GameWebView(frame: .zero, configuration: c)
        let eyesFree = EyesFree(view: v)
        v.configuration.userContentController.add(eyesFree, name: "voice")
        v.isOpaque = false
        v.backgroundColor = .black
        v.scrollView.backgroundColor = .black
        v.scrollView.contentInsetAdjustmentBehavior = .never
        v.scrollView.bounces = false
        v.allowsLinkPreview = false
        v.navigationDelegate = context.coordinator
        v.uiDelegate = context.coordinator
        #if DEBUG
        v.isInspectable = true
        #endif
        context.coordinator.watchMemoryPressure(v)
        v.load(URLRequest(url: BundleFiles.home))
        return v
    }

    func updateUIView(_ v: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        private var memoryWarning: NSObjectProtocol?
        func watchMemoryPressure(_ view: WKWebView) {
            // Episode Two only: other products share this native shell.
            guard Bundle.main.bundleIdentifier == "com.purplejam.pitchblack.episode2" else { return }
            if let memoryWarning { NotificationCenter.default.removeObserver(memoryWarning) }
            memoryWarning = NotificationCenter.default.addObserver(forName: UIApplication.didReceiveMemoryWarningNotification,
                object: nil, queue: .main) { [weak view] _ in
                view?.evaluateJavaScript("typeof PB !== 'undefined' && PB.trimIdleCompressed?.()")
            }
        }
        deinit {
            if let memoryWarning { NotificationCenter.default.removeObserver(memoryWarning) }
        }
        func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
            // The game asks for this when it needs the sound back, for example after a call.
            if m.name == "playing" {
                do { try AVAudioSession.sharedInstance().setActive(true) } catch { log.error("[PitchBlack] audio session: \(error.localizedDescription, privacy: .public)") }
                return
            }
            log.error("[PitchBlack] \(String(describing: m.body), privacy: .public)")
        }
        func webView(_ v: WKWebView, didFinish n: WKNavigation!) {
            log.notice("[PitchBlack] page loaded")
            if SelfTest.wanted { Task { await SelfTest.run(v) } }
        }
        func webView(_ v: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
            log.error("[PitchBlack] load failed: \(e.localizedDescription, privacy: .public)")
        }
        // iOS can discard the page under memory pressure. Progress is saved, so reload to the title.
        func webViewWebContentProcessDidTerminate(_ v: WKWebView) {
            log.error("[PitchBlack] web process ended, reloading")
            v.load(URLRequest(url: BundleFiles.home))
        }
        func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction) async -> WKNavigationActionPolicy {
            guard let u = a.request.url else { return .cancel }
            if u.scheme == "pitchblack" || u.scheme == "about" || u.scheme == "blob" { return .allow }
            if a.navigationType == .linkActivated, u.scheme == "https" { await UIApplication.shared.open(u) }
            return .cancel
        }
        func webView(_ v: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
            // Only the bundled page can ask. iOS still asks the player for the microphone itself.
            f.isMainFrame && o.protocol == "pitchblack" && type == .microphone ? .grant : .deny
        }
    }
}
