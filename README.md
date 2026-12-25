# Game Night

Original board games for exactly four people. A Mac is the shared table, and each player's phone is a private hand for secret cards, bids, votes and orders. Most of the game happens out loud: bargaining, bluffing and blaming.

## Play

1. Install [Node.js](https://nodejs.org).
2. Double-click `Start Game Night.command`, or run `node server.js` and open http://localhost:4040.
3. Scan the QR code with four phones on the same Wi-Fi and take a seat. Robots can fill empty seats.
4. Pick a box from the shelf. **Watch how to play** shows a short narrated film with example rounds.

It works without internet and needs nothing installed on the phones. If a phone locks, it gets its seat back when it wakes. If the Mac restarts, the game can be carried on.

## Make a game

Each game is a folder in `games/`. [GAME_KIT.md](GAME_KIT.md) explains the parts. To test one:

```sh
npm install
npm test
node tools/simulate.js <game>
node tools/play.js <game> --mode=bot
```

The how-to-play films are made from `games/<game>/lesson/`: the example rounds run through the real rules, and the real screens are filmed. [tools/video/GUIDE.md](tools/video/GUIDE.md) explains how. Making one needs ffmpeg and the free Kokoro voice.

## Credits

The films are spoken by [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) (MIT).

QR codes are drawn by [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT licence).
