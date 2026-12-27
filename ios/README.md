# The iPhone app

A thin wrapper that carries the whole game inside it, so it plays with no signal. Swift files are in `Shared/`.

On every build, `copy-web.sh` copies `../site` into the app and tells it where the match server is. The game itself is the same as on the website, so change it in `site/`, not here.

## Build and install

Open `AudioPong2.xcodeproj`, choose your team, and run. Or:

```sh
xcodebuild -project AudioPong2.xcodeproj -target PitchBlackAudioPong -configuration Release -sdk iphoneos \
  -allowProvisioningUpdates DEVELOPMENT_TEAM=<your team ID> PONG_SERVER=https://<your match server>
```

If the bundle identifier is taken by another team, change `com.purplejam.pitchblack.audiopong2` in `tools/make-project.py` and run it again from this folder: `python3 tools/make-project.py .`

`PONG_SERVER` is the address printed when you deploy `server/`. Without it the app hides online matches. Invite links open the website, so a friend does not need the app. The server accepts the app's own address, `pitchblack://localhost`; keep it, because it is also where progress is saved.

To check every sound on a real phone, launch with `--selftest`: `xcrun devicectl device process launch --console --device <device> com.purplejam.pitchblack.audiopong2 --selftest`. The other tests in `Shared/SelfTest.swift` belong to Pitch Black 2, which shares this wrapper.
