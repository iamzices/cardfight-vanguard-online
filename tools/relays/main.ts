/**
 * Says which relays answer in this browser and this network. Open `/tools/relays/` while `npm run dev` runs.
 */
import { RELAYS } from '#match/friends/peers.ts';

const PATIENCE = 10_000;

/** A relay that answers offers an address under which it would pass things on. */
async function answers(relay: RTCIceServer): Promise<boolean> {
  const connection = new RTCPeerConnection({ iceServers: [relay], iceTransportPolicy: 'relay' });
  const offer = new Promise<boolean>((done) => {
    connection.onicecandidate = ({ candidate }) => {
      if (candidate) done(true);
    };
    setTimeout(() => done(false), PATIENCE);
  });
  connection.createDataChannel('');
  await connection.setLocalDescription();
  const answered = await offer;
  connection.close();
  return answered;
}

for (const { urls, ...access } of RELAYS)
  for (const url of [urls].flat()) {
    const line = document.body.appendChild(document.createElement('p'));
    line.textContent = `… ${url}`;
    void answers({ urls: url, ...access }).then((ok) => {
      line.textContent = `${ok ? '✓' : '✗'} ${url}`;
    });
  }
