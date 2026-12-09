import { createHash } from 'node:crypto';
import { beforeEach, expect, it, vi } from 'vitest';
const runtime = vi.hoisted(() => ({ env: undefined as any }));
vi.mock('../../src/server/db/cloudflare_env.js', () => ({ getCloudflareEnv: () => runtime.env }));
import { FileSystemPdfCardStorage } from '../../src/server/credentials/card_pdf_storage.js';

const school = '00000000-0000-4000-8000-000000000001';
const student = '00000000-0000-4000-8000-000000000002';
const credential = '00000000-0000-4000-8000-000000000003';
beforeEach(() => { runtime.env = undefined; });

it('persists cards and batches in private R2 and verifies subsequent downloads without a local disk', async () => {
  const objects = new Map<string, Buffer>();
  const put = vi.fn(async (key: string, bytes: Uint8Array) => { objects.set(key, Buffer.from(bytes)); });
  const get = vi.fn(async (key: string) => objects.has(key) ? { arrayBuffer: async () => new Uint8Array(objects.get(key)!).buffer } : null);
  runtime.env = { REPORTS_BUCKET: { put, get } };
  const storage = new FileSystemPdfCardStorage('/unwritable/card-storage');
  const params = { schoolId: school, studentId: student, credentialId: credential, token: 'ab'.repeat(32) };
  const card = await storage.generateCardPdf(params);
  const bytes = await storage.readPdfArtifact(school, card.artifactPath, card.checksum);
  expect(bytes.toString('ascii', 0, 8)).toBe('%PDF-1.4');
  expect(put).toHaveBeenCalledWith(`credentials/schools/${school}/cards/${credential}.pdf`, expect.any(Buffer), {
    httpMetadata: { contentType: 'application/pdf', cacheControl: 'private, no-store' },
  });
  const batch = await storage.generateBatchPdf({ schoolId: school, batchId: credential, sectionId: student, items: [] });
  expect((await storage.readPdfArtifact(school, batch.artifactPath, batch.checksum)).toString()).toContain('%PDF');
  await expect(storage.readPdfArtifact(student, card.artifactPath, card.checksum)).rejects.toThrow();
  await expect(storage.readPdfArtifact(school, '/storage/schools/' + school + '/cards/../../x.pdf', card.checksum)).rejects.toThrow();
  objects.set(`credentials/schools/${school}/cards/${credential}.pdf`, Buffer.from('corrupt'));
  await expect(storage.readPdfArtifact(school, card.artifactPath, card.checksum)).rejects.toThrow();
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(card.checksum);
});

it('fails closed when a Worker has no R2 binding or R2 cannot save the PDF', async () => {
  const storage = new FileSystemPdfCardStorage('/unwritable/card-storage');
  const params = { schoolId: school, studentId: student, credentialId: credential, token: 'ab'.repeat(32) };
  runtime.env = {};
  await expect(storage.generateCardPdf(params)).rejects.toMatchObject({ code: 'DEPENDENCY_UNAVAILABLE' });
  runtime.env = { REPORTS_BUCKET: { put: async () => { throw new Error('offline'); } } };
  await expect(storage.generateCardPdf(params)).rejects.toThrow();
});

it('caches A4 and PVC from verified individual artifacts with one R2 read per card', async () => {
  const objects=new Map<string,Buffer>();
  const get=vi.fn(async(key:string)=>objects.has(key)?{arrayBuffer:async()=>new Uint8Array(objects.get(key)!).buffer}:null);
  const put=vi.fn(async(key:string,bytes:Uint8Array)=>{objects.set(key,Buffer.from(bytes));});
  runtime.env={REPORTS_BUCKET:{get,put}};
  const storage=new FileSystemPdfCardStorage('/unused');
  const item=await storage.generateCardPdf({schoolId:school,studentId:student,credentialId:credential,token:'ab'.repeat(32)});
  const batch=await storage.generateBatchPdf({schoolId:school,batchId:student,items:[{...item,studentId:student,credentialId:credential,studentCode:'00000001',studentName:'Registro Sintético'}]});
  expect(batch.printArtifactPath).toBe(`/storage/schools/${school}/batch-prints/${student}.pdf`);
  expect(get).toHaveBeenCalledTimes(1);
  expect((await storage.readPdfArtifact(school,batch.artifactPath,batch.checksum)).toString()).toContain('/MediaBox [0 0 595.28 841.89]');
  expect((await storage.readPdfArtifact(school,batch.printArtifactPath!,batch.printChecksum!)).toString()).toContain('/MediaBox [0 0 242.65 153.01]');
});


it('embeds current sanitized RGB JPEG without resizing and keeps the QR through batch printing', async () => {
  const { default: sharp } = await import('sharp');
  const photo=await sharp({create:{width:120,height:180,channels:3,background:'#4599aa'}}).jpeg().toBuffer();
  const objects=new Map<string,Buffer>();
  runtime.env={REPORTS_BUCKET:{get:async(key:string)=>objects.has(key)?{arrayBuffer:async()=>new Uint8Array(objects.get(key)!).buffer}:null,put:async(key:string,bytes:Uint8Array)=>{objects.set(key,Buffer.from(bytes));}}};
  const storage=new FileSystemPdfCardStorage('/unused');
  const item=await storage.generateCardPdf({schoolId:school,studentId:student,credentialId:credential,token:'ab'.repeat(32),studentPhoto:photo,studentName:'Synthetic Student'});
  const pdf=(await storage.readPdfArtifact(school,item.artifactPath,item.checksum)).toString('latin1');
  expect(pdf).toContain('/W 120 /H 180');
  expect(pdf).toContain(photo.toString('hex').slice(0,100));
  const batch=await storage.generateBatchPdf({schoolId:school,batchId:student,items:[{...item,studentId:student,credentialId:credential,studentName:'Synthetic Student',studentPhoto:photo}]});
  const pvc=(await storage.readPdfArtifact(school,batch.printArtifactPath!,batch.printChecksum!)).toString('latin1');
  expect(pvc).toContain('/W 120 /H 180');
  expect(pvc).toContain('% StudentCardQR 37');
});
