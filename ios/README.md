# The iPhone app

A thin wrapper that carries the whole game inside it, so it plays with no signal. Swift files are in `Shared/`.

On every build, `copy-web.sh` copies `../site` into the app and applies `app.patch`, the changes only the app needs:

- it notices when iOS stops the sound (a call, Siri, an alarm) and shows the pause menu instead of freezing
- it pauses when headphones are unplugged
- it looks for the match server again when the signal comes back
- small wording and layout fixes

So change the game in `site/`, not here. If a change to `site/` clashes with the patch, the build stops. To remake the patch:

```sh
cp -R ../site /tmp/a && ./copy-web.sh /tmp/b      # b is the app's version. Fix whatever failed in b
cd /tmp && diff -ru a b > app.patch               # keep AP_SERVER="__SERVER__" in the result
```

## Build and install

Open `AudioPong2.xcodeproj`, choose your team, and run. Or:

```sh
xcodebuild -project AudioPong2.xcodeproj -target PitchBlackAudioPong -configuration Release -sdk iphoneos \
  -allowProvisioningUpdates DEVELOPMENT_TEAM=<your team ID> PONG_SERVER=https://<your match server>
```

If the bundle identifier is taken by another team, change `com.purplejam.pitchblack.audiopong2` in `tools/make-project.py` and run it again from this folder: `python3 tools/make-project.py .`

`PONG_SERVER` is the address printed when you deploy `server/`. Without it the app hides online matches. Invite links open the website, so a friend does not need the app. The server accepts the app's own address, `pitchblack://localhost`; keep it, because it is also where progress is saved.

To check every sound on a real phone, launch with `--selftest`: `xcrun devicectl device process launch --console --device <device> com.purplejam.pitchblack.audiopong2 --selftest`. The other tests in `Shared/SelfTest.swift` belong to Pitch Black 2, which shares this wrapper.
