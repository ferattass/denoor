import { Client } from 'ssh2';
import { sunucu } from './sunucu-kimlik.mjs';
import { writeFileSync } from 'fs';

const conn = new Client();
conn.on('ready', () => {
  conn.exec('docker logs denoor-api', (err, stream) => {
    if (err) throw err;
    let logs = '';
    stream.on('close', (code, signal) => {
      console.log(logs);
      conn.end();
    }).on('data', (data) => {
      logs += data.toString();
    }).stderr.on('data', (data) => {
      logs += data.toString();
    });
  });
}).connect({
  ...sunucu(),
  port: 22,
  tryKeyboard: true,
});
