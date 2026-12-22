# Signing, notarization and auto-updates

ALLAI-CHAT currently ships **ad-hoc signed** macOS builds. They run after the
usual Gatekeeper bypass (right-click → Open), and the app updates them through a
GitHub-API fallback (see section 5) because Squirrel.Mac cannot install into an
unsigned bundle. Users still see a “developer cannot be verified” warning on
first launch, and the app is not notarized.

To remove the warning and use the standard updater you need an **Apple Developer
Program** membership and a **Developer ID Application** certificate.

## What you need

| Item | Cost / where to get it |
| --- | --- |
| Apple Developer Program membership | $99/year, <https://developer.apple.com/programs/> |
| Developer ID Application certificate | Free with the membership |
| Team ID (10 characters) | <https://developer.apple.com/account> → Membership |
| App-specific password | <https://appleid.apple.com> → Sign-In and Security → App-Specific Passwords |

An Apple ID with two-factor authentication is required. The certificate is
created in Xcode or in the developer portal; it is just a file — you do not need
to buy anything else.

## 1. Create the certificate

**With Xcode (easiest):**

1. Xcode → Settings → Accounts → add your Apple ID.
2. Select the team → **Manage Certificates** → **+** → **Developer ID
   Application**.
3. The certificate appears in **Keychain Access** under *My Certificates*.

**Without Xcode:** in the developer portal open *Certificates, Identifiers &
Profiles* → **Certificates** → **+** → **Developer ID Application**, upload a
CSR generated in Keychain Access (*Certificate Assistant → Request a
Certificate From a Certificate Authority*), then download and install the
certificate.

## 2. Export the certificate as .p12

1. Keychain Access → *My Certificates* → find **Developer ID Application: …**.
2. Right-click → **Export** → format **Personal Information Exchange (.p12)**.
3. Set a password — this becomes `CSC_KEY_PASSWORD`.

## 3. Add GitHub Actions secrets

In the repository: **Settings → Secrets and variables → Actions → New
repository secret**.

| Secret | Value |
| --- | --- |
| `CSC_LINK` | base64 of the .p12: `base64 -i certificate.p12 \| pbcopy` |
| `CSC_KEY_PASSWORD` | the .p12 export password |
| `APPLE_ID` | your Apple ID email |
| `APPLE_APP_SPECIFIC_PASSWORD` | the app-specific password from appleid.apple.com |
| `APPLE_TEAM_ID` | your 10-character Team ID |

The release workflow already passes these variables to `electron-builder`.
When they are present, electron-builder signs the app and notarizes it
automatically (`@electron/notarize` / `notarytool`); when they are absent, the
build falls back to ad-hoc signing via `scripts/after-pack.cjs`.

> Prefer an App Store Connect API key? Set `APPLE_API_KEY`,
> `APPLE_API_KEY_ID` and `APPLE_API_ISSUER` instead of the Apple ID secrets.

## 4. Cut a signed release

```bash
npm version patch --no-git-tag-version
git commit -am "release: vX.Y.Z"
git push
git tag -a vX.Y.Z -m "ALLAI-CHAT X.Y.Z"
git push origin vX.Y.Z
```

Verify the downloaded build:

```bash
codesign -dv --verbose=4 "/Applications/ALLAI-CHAT.app"     # Authority=Developer ID Application
spctl -a -vv "/Applications/ALLAI-CHAT.app"                # accepted, source=Notarized Developer ID
xcrun stapler validate "/Applications/ALLAI-CHAT.app"      # The validate action worked
```

## 5. Auto-updates

The app uses `electron-updater` against GitHub Releases on Windows and Linux,
and a small GitHub-API fallback on macOS because Squirrel.Mac refuses to install
an update into an ad-hoc signed bundle.

The release workflow still uploads:

- `latest-mac.yml` + `*.zip` (macOS, both architectures),
- `latest.yml` + `*.exe` (Windows NSIS),
- `latest-linux.yml` + `*.AppImage` (Linux).

Behaviour:

- **Windows / Linux AppImage:** updates are downloaded in the background and
  installed on restart (or via **Check for Updates…**).
- **macOS (ad-hoc signed, current releases):** **ALLAI-CHAT → Check for
  Updates…** asks the GitHub API for the latest release, picks
  `ALLAI-CHAT-<version>-<arch>.zip`, verifies the asset's SHA-256 digest,
  unpacks it with `ditto` and replaces the running `.app` after the process
  exits, then relaunches it. The bundle must be in a writable folder; from a
  mounted DMG or an App Translocation path the app falls back to opening the
  release page. A transient launch check asks once per version; "Later" is
  remembered in `updates.json` in the app data folder.
- **macOS (Developer ID signed):** `electron-updater`/Squirrel.Mac is used
  instead, exactly like the Windows path. Signing is still required to remove
  the first-launch Gatekeeper warning and for notarization, but no longer for
  updates.
- **Linux .deb:** no self-update; install the new package.

After the first signed release, macOS auto-updates work with no additional
configuration.

### Pre-releases and the update channel

Stable 2.0.0 was published from `main` (tag `v2.0.0`) with the 1.x identity, so
existing installations update in place. The 2.0 betas were published from branch
`2.0` as **GitHub pre-releases**, which is what kept them away from 1.x
installations. The same rules apply to any future pre-release:

- a tag containing a dash (`v2.0.0-beta.2`) sets
  `prerelease: contains(github.ref_name, '-')` in `.github/workflows/release.yml`,
  so the release is marked *pre-release*;
- GitHub's `releases/latest` — queried by the macOS fallback updater **and** by
  `electron-updater`'s `latest` channel — skips pre-releases and drafts, so 1.9.x
  never offers a beta;
- `artifactName` is pinned to `ALLAI-CHAT-${version}-${arch}.${ext}`: the macOS
  updater looks for `ALLAI-CHAT-<version>-<arch>.zip` by name. Icons and product
  names changed during the beta, but the artifact name did not, so a 1.x install
  could move to stable 2.0. Do not let `productName` leak into the artifact name.

The beta was a separate application (`appId com.allaichat.app.beta`), so it had
its own Full Disk Access grant and its own copy of `latest-mac.yml` handling; a
beta never replaced the 1.x bundle. Stable 2.0.0 retired that application and
uses `com.allaichat.app` again.

## Windows code signing (optional)

Windows builds are unsigned, so SmartScreen shows “More info → Run anyway” on
first launch. If you want to remove that, buy an OV/EV code-signing certificate
from a CA and add its `.pfx` as `CSC_LINK` / `CSC_KEY_PASSWORD` for the Windows
job (use separate secrets; do not reuse the Apple certificate).

## Notes

- Notarization uploads the app to Apple’s notary service and typically takes a
  few minutes per architecture.
- The ad-hoc fallback in `scripts/after-pack.cjs` is intentional: without a
  Developer ID, macOS on Apple Silicon refuses to launch completely unsigned
  arm64 bundles.
- Never commit certificates, passwords or API keys. Keep them in GitHub
  Actions secrets only.
