# Security Policy

## Report a problem

Please report security problems privately, with [this form](https://github.com/TheAgencyMGE/uw-simulator/security/advisories/new), not in a public issue. Include:

- what you found
- the steps to reproduce it
- what a player or the server could lose
- a suggested fix, if you have one

Please do not post working cheat scripts, scanners for private campus codes, ways to reveal players' IP addresses, or messages that crash the server until there has been a chance to fix them. Do not test against somebody else's running server: it is easy to run your own.

This is a hobby project with no bug bounty, but you will be thanked in the release notes if you would like to be.

## Supported versions

Only the latest `main` branch is supported.

## Areas that need care

- **Voice.** Proximity voice is off by default, and all sound goes through the game server. Direct WebRTC connections would show players each other's IP addresses, even to people who only listen, so they are gone from the code and `tests/voice.test.ts` fails if they return. The server picks the listeners from the positions it has checked: both people must have turned voice on and be within 30 meters. It keeps no sound, but it could be listened to by whoever runs the server, and any listener can record.
- **Secrets.** Anything sent to the browser is public. Never commit TURN credentials, keys, tokens or `.env` files.
- **Messages.** Campus codes, chat, names, movement and every other message must be checked and rate limited on the server.
- **Proxies.** `TRUST_PROXY` must equal the number of proxies in front of the server. The default is 1. With no proxy set it to 0, otherwise anyone can fake their address and avoid the limits per address.
