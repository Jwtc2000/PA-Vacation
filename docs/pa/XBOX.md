# Playing in Edge on an Xbox

Last checked December 25, 2026. **Nobody has played this game on a real Xbox yet.** The code was tried in desktop Chromium with a made-up controller.

## For players

1. Open the game in Microsoft Edge on the console and press A on the opening screen.
2. Hold the Menu button (☰) and choose **Use game controls**. The controller now plays the game. Hold Menu again to get the pointer back.

To write a name or a message, press A on the box: the game shows its own keys. A USB keyboard and mouse work as on a computer.

## What we know

| Claim | Status |
|---|---|
| Edge on the console can play some web games with the controller, and has a "gamepad mode" left by holding Menu | Confirmed by [Xbox Support](https://support.xbox.com/en-US/help/hardware-network/console/use-microsoft-edge-on-xbox) |
| The controller starts as a pointer, and Menu, "Use game controls" switches it | Reported by [webЯcade's guide](https://docs.webrcade.com/platforms/xbox/), whose games run this way, and by an [Xbox One X player](https://itch.io/t/2916682/gamepad-support) |
| A page can switch it by itself with `navigator.gamepadInputEmulation = "gamepad"` | **Not confirmed.** Microsoft's [page about it](https://learn.microsoft.com/en-us/previous-versions/windows/uwp/xbox-apps/how-to-disable-mouse-mode) is from 2017, archived, and is about Xbox apps, not today's Edge |
| WebGL 2, which the game needs | A Microsoft engineer [wrote in 2021](https://groups.google.com/g/webgl-dev-list/c/Kd4UaVmki-g) that Edge on Xbox had only WebGL 1, because of the Xbox One, and that it should work on Series X and S. No newer word found |
| Speed and memory | Unknown. Players of another 3D game reported crashes at high detail on an Xbox One X |
| What B does in game controls | Unknown. As a pointer it is the browser's Back |

## What the game does there

Code: `src/controls/console.ts`, `xbox.ts` and `typing.ts`.

- Shows how to switch until the controller has been used as one.
- Sets `gamepadInputEmulation` if the browser has it. If it does nothing, the player still has the Menu button.
- Takes B's Back step, so it closes a window or pauses and does not leave the game.
- Ignores keys that the browser sends for a button the game already read.
- Does not capture the pointer until a letter is typed on a keyboard, so nobody with only a controller loses it.
- Starts on low graphics, 60 frames a second at most. Saved settings win.

`?xbox` in the address turns this on in any browser.

## To try on a console

- Does the opening screen appear, or the message about WebGL 2?
- Does **Use game controls** make the hint go away, and do sticks, A, B, X, Y and Menu work?
- Does B stay in the game, also in full screen?
- Is there sound? Is it smooth downtown?
