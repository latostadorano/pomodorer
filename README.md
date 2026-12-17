# POMODORER

There is a version of you that knows exactly what time it is. You are probably not that version right now, and that is okay, that is actually why you are here.

![Pomodorer home screen](assets/state_1.png)

---

## What this is

Pomodorer is a timer. It sits on your screen and it watches the time so that you don't have to. You have other things to do. Important things. Things that require you to go somewhere inside yourself that doesn't have clocks.

I thought about what it feels like to look up from something you love — a problem, a drawing, a sentence that isn't working yet — and realize that four hours have passed and your coffee is cold and the light in the room has changed completely without your permission. I made this for that feeling. Not to prevent it. Just to put a small, quiet thing next to it.

---

## What it does

It counts. It glows a little. When it's done it makes a sound — not a loud sound, more like someone touching your shoulder very gently, the way a considerate person would.

![One timer running](assets/1_timer.png)

You can run more than one timer at once, if you are the kind of person who is doing more than one thing at once, which you probably are. Each one gets its own color — the first one red, the rest drawn at random from a warm palette, pale yellow down to deep wine. They breathe.

![Two timers running](assets/2_timers.png)

There is a mode where the timer lives as a thin line at the edge of your screen. A strip of light. You barely see it. But it's there, and you know it's there, and somehow that is enough.

![Vertical mode](assets/vertical_mode.png)

---

## How to use it

Open it. Type how long you want to focus — `25m`, `1h`, `45m`, whatever feels true right now. Type how long you want to rest. Press START, or just press Enter, which feels more like a beginning somehow.

Then go. Go do the thing. The timer will hold the time for you. When the focus is over it will tell you. When the rest is over it will tell you again. You decide what to do with that information.

If you don't want a rest, type `0`. Then there is no rest — when the focus is over, it just asks you, quietly, whether you want to go again.

That's all. That is genuinely all.

---

## Web version

**[→ Open Pomodorer in your browser](https://latostadorano.github.io/pomodorer/pomodorer_web/)**

Nothing to install. It's already there.

### On a tablet

On touch screens the durations become sliders, the buttons get bigger, and in portrait the remaining time sits large on the bar, just like in landscape.

There's also a small **×** in the top-right corner. It's meant for an Android tablet running the page in a kiosk browser: tapping it opens the launcher, so the tablet can go back to being a tablet (a browser, a game of Go) while the timer keeps counting in the background. It opens [Olauncher](https://github.com/tanujnotes/Olauncher) through an `intent:` link; in Fully Kiosk Browser that needs **Web Content Settings → Open Other URL Schemes** turned on. Elsewhere it does nothing, and on iPhone and on phones held sideways it isn't shown.

If you use Fully Kiosk, turn on **Toolbars and Appearance → Show Status Bar** and **Show Navigation Bar**. That keeps the clock and battery visible, and the Home button always gets you out.

### On a phone

Turn it sideways and the color takes over almost everything. Where the browser allows it, **⤢** in the corner makes it full screen (iPhone Safari usually doesn't).

You can keep it on your home screen, like a small red door. On iPhone, in Safari: **Share → Add to Home Screen**. On Android, in Chrome: **⋮ → Add to Home screen**. If you use a private room, open its link first and wait for the green dot, so the icon remembers it. Touch the screen once when you open it: phones keep the sound off until you do.

### The same timer, everywhere

Sometimes you are in two places. The tablet on the table, the phone in the other room. With a private room code, they all hold the same timer: pause it here, and it pauses there.

This part is off unless you open a private link, so the public page never talks to a server about your time. A room doesn't send every second. It only remembers when things began, and each device works out the rest from the clock.

Rooms on this page are ours. If you want your own, fork this, create a free [Firebase](https://firebase.google.com) Realtime Database, publish the rules in `firebase/database.rules.json`, and put your web config in `pomodorer_web/sync.js`. Then, in the database console, add a long random code under `allowed` with the value `true`, and open `…/pomodorer_web/#room=YOUR_CODE&name=US` once on each device. Whoever has that link can move your timer, so keep it close. On iPhone, Safari keeps the room in the page's address (the home screen icon needs it), so don't share that address either.

The engine has tests: `node --test tests/engine.test.js`.

## Mac app

**[→ Download Pomodorer for Mac (.dmg)](https://github.com/latostadorano/pomodorer/raw/main/pomodorer_mac/Pomodorer-1.0.0-arm64.dmg)**

Open the `.dmg`. Drag it to Applications. Open it. There it is.

### macOS blocks the app / offers to delete it

The `.dmg` and the app inside it are not signed with an Apple Developer certificate (no paid Apple Developer account is behind this project, so it's not notarized either — only an ad-hoc signature is present). Since macOS Sequoia, Gatekeeper is stricter with unsigned apps downloaded from the internet: instead of the old "Open Anyway" prompt, it may only offer to move the app to the Trash, with no option to run it.

This is not a sign of malicious code — it's just missing a paid Apple Developer signature/notarization. To run it anyway on your own Mac:

```bash
xattr -cr /Applications/Pomodorer.app
```

This removes the quarantine flag the browser attached on download. Then open the app normally. (This only affects your local copy — it doesn't help other people who download the `.dmg`, since they'll get the same quarantine flag again.)

If you'd rather avoid this entirely, use the [web version](https://latostadorano.github.io/pomodorer/pomodorer_web/) — no install, no Gatekeeper.

---

## Who this is for

It's for you, specifically. I don't know your name but I know that sometimes you lose track of time in a way that feels like a superpower and a problem at the same time. I know you've opened a document at noon and emerged at dusk slightly confused about what happened to the afternoon, but also — the thing got done. The thing is better now. You went somewhere and you came back.

Pomodorer doesn't try to fix that. It just stands at the door and keeps a light on.

---

## En español

Pomodorer es un temporizador para las personas que se pierden dentro del tiempo. No para corregirlas — para acompañarlas. Puedes correr varias sesiones a la vez, cada una con su propio color, su propio ritmo. Si no quieres descanso, pon `0`: al terminar, solo te pregunta si quieres otra vuelta. Hay una tira de luz en el borde de la pantalla que dice: *sigues aquí, el tiempo sigue aquí, todo está bien.* Puedes usarlo en el navegador o instalarlo en tu Mac. En una tablet, la **×** de la esquina te saca al inicio para usar la tablet en otra cosa (jugar Go, por ejemplo) sin detener el timer. No te pide nada. Solo cuenta.

En el celular puedes agregarlo a la pantalla de inicio: en iPhone, desde Safari, **Compartir → Agregar a inicio**; en Android, desde Chrome, **⋮ → Agregar a la pantalla principal**.

Y si estás en dos lugares a la vez, un enlace privado hace que todos tus dispositivos compartan el mismo timer: lo pausas aquí y se pausa allá. Sin ese enlace, la página pública no le cuenta tu tiempo a ningún servidor.

---

Free to use, copy and change, under the [MIT license](LICENSE).

*Pomodorer está en constante cambio. Vuelve cuando puedas.*
