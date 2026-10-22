import { Client } from 'ssh2';
import { sunucu, uretimSirlari } from './sunucu-kimlik.mjs';
import { readFileSync, writeFileSync, createReadStream } from 'fs';
import { execSync } from 'child_process';

const sshParams = {
  ...sunucu(),
  port: 22,
  tryKeyboard: true,
};

async function run() {
  console.log('1. Proje dosyalari paketleniyor (node_modules haric)...');
  try {
    execSync('tar -czf project.tar.gz --exclude node_modules --exclude .git --exclude dist --exclude apps/pos/dist --exclude apps/api/dist --exclude packages/shared/dist --exclude packages/okc/dist .', { stdio: 'inherit' });
  } catch (err) {
    console.error('Tar hatasi:', err);
    return;
  }

  console.log('2. Uretim .env dosyasi hazirlaniyor...');
  // Sirlar depoda DEGIL, .env.deploy icinde durur (bkz. sunucu-kimlik.mjs).
  const sir = uretimSirlari();
  const prodEnv = `
POSTGRES_USER=${sir.POSTGRES_USER}
POSTGRES_PASSWORD=${sir.POSTGRES_PASSWORD}
POSTGRES_DB=${sir.POSTGRES_DB}
DATABASE_URL=postgresql://${sir.POSTGRES_USER}:${encodeURIComponent(sir.POSTGRES_PASSWORD)}@db:5432/${sir.POSTGRES_DB}?schema=public

API_PORT=5180
NODE_ENV=production
TZ=Europe/Istanbul

JWT_SECRET=${sir.JWT_SECRET}
JWT_ACCESS_TTL=12h
JWT_REFRESH_TTL=30d

# Hetzner kurulumunda Kopru modu aktif
OKC_BRIDGE=true
OKC_DRIVER=mock

SEED_PLATFORM_EMAIL=${sir.SEED_PLATFORM_EMAIL}
SEED_PLATFORM_PASSWORD=${sir.SEED_PLATFORM_PASSWORD}

SEED_TENANT_SLUG=denoor-merkez
SEED_TENANT_NAME=DENOOR

WEB_DIST=/app/apps/pos/dist
BACKUP_ENABLED=true
BACKUP_CRON=0 3 * * *
BACKUP_DIR=/app/infra/backups
BACKUP_RETENTION_DAYS=14
BACKUP_PASSPHRASE=${sir.BACKUP_PASSPHRASE}
`;
  writeFileSync('prod.env', prodEnv.trim());

  console.log('3. Sunucuya baglaniliyor...');
  const conn = new Client();

  conn.on('ready', () => {
    console.log('Baglanti basarili! Sunucu ayarlari yapiliyor...');
    
    console.log('4. Dosyalar kopyalaniyor (project.tar.gz)...');
    
    // SFTP yerine dogrudan cat komutuna stream yapiyoruz
    conn.exec('cat > /root/project.tar.gz', (err, stream) => {
      if (err) throw err;
      
      const fileStream = createReadStream('project.tar.gz');
      fileStream.pipe(stream);
      
      stream.on('close', () => {
        console.log('Proje aktarildi. .env kopyalaniyor...');
        
        conn.exec('cat > /root/.env', (err, envStream) => {
          if (err) throw err;
          
          const envFileStream = createReadStream('prod.env');
          envFileStream.pipe(envStream);
          
          envStream.on('close', () => {
            console.log('.env aktarildi.');
            
            console.log('5. Kurulum komutlari calistiriliyor (Bu islem 3-4 dakika surebilir)...');
            const commands = [
              'mkdir -p /root/denoor',
              'tar -xzf /root/project.tar.gz -C /root/denoor',
              'mv /root/.env /root/denoor/.env',
              'cd /root/denoor',
              'apt update -y',
              'if ! command -v docker &> /dev/null; then curl -fsSL https://get.docker.com | sh; fi',
              'docker compose --env-file .env -f infra/docker-compose.prod.yml up -d --build',
              'sleep 10',
              'docker exec denoor-api sh -c "node apps/api/dist/prisma/seed.js" || echo "Seed basarisiz oldu veya zaten dolu"',
            ].join(' && ');

            conn.exec(commands, (err, execStream) => {
              if (err) throw err;
              execStream.on('close', (code, signal) => {
                console.log('Kurulum tamamlandi! Kapatiliyor...');
                conn.end();
              }).on('data', (data) => {
                process.stdout.write(data);
              }).stderr.on('data', (data) => {
                process.stderr.write(data);
              });
            });
          });
        });
      });
    });
  }).on('error', (err) => {
    console.error('SSH Hatasi:', err);
  }).connect(sshParams);
}

run();
