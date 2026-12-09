import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { FileSystemPdfCardStorage, renderBatchPrintPdf } from '../../src/server/credentials/card_pdf_storage.js';
import { encodeQrMatrix } from '../../src/server/credentials/qr_matrix.js';

it('reuses verified individual QR in A4 and PVC without rotating tokens or decoding photographs', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'card-layouts-'));
  try {
    const storage = new FileSystemPdfCardStorage(root);
    const schoolId='00000000-0000-4000-8000-000000000001';
    const token='ab'.repeat(32);
    const cards=[];
    for(let i=0;i<9;i++) {
      const credentialId=`00000000-0000-4000-8000-${String(i+2).padStart(12,'0')}`;
      const artifact=await storage.generateCardPdf({schoolId,studentId:credentialId,credentialId,token,
        schoolName:'I.E. Demo Cloudflare Â· Datos Ficticios',studentName:'Registro SintÃ©tico',studentCode:'00000295'});
      cards.push({...artifact,credentialId,studentName:'Registro SintÃ©tico',studentCode:'00000295',version:2});
    }
    const info={batchId:schoolId,schoolName:'I.E. Demo Cloudflare Â· Datos Ficticios',academicYearName:'2026',levelName:'Primaria',sectionLabel:'A',groupLabel:'4.Â° C',shiftLabel:'Primaria Â· MaÃ±ana',cards};
    const read=(p:string,c:string)=>storage.readPdfArtifact(schoolId,p,c);
    const a4=(await renderBatchPrintPdf(info,read,'a4')).toString('latin1');
    const pvc=(await renderBatchPrintPdf(info,read,'pvc')).toString('latin1');
    expect(a4.match(/\/MediaBox \[0 0 595\.28 841\.89\]/g)).toHaveLength(2);
    expect(pvc.match(/\/MediaBox \[0 0 242\.65 153\.01\]/g)).toHaveLength(9);
    for(const pdf of [a4,pvc]) {
      expect(pdf).not.toContain('Datos Ficticios');
      expect(pdf).not.toContain('C\\323DIGO ESTUDIANTIL');
      expect(pdf).toContain('Parado de Bellido');
      expect(pdf).toContain('(DNI)');
      expect(pdf).toContain('/W 96 /H 96');
      expect(pdf.match(/% StudentCardQR 37/g)).toHaveLength(9);
      const block=pdf.match(/0\.106 0\.082 0\.141 rg\n((?:[\d.]+ [\d.]+ [\d.]+ [\d.]+ re f\n)+)/)![1];
      expect(block.trim().split('\n').length).toBe(encodeQrMatrix(token).flat().filter(Boolean).length);
      expect(pdf).not.toContain(token);
    }
  } finally {rmSync(root,{recursive:true,force:true});}
});


it('uses current photos after issuance and removes deleted photos without rotating QR', async () => {
  const { default: sharp } = await import('sharp');
  const photo=await sharp({create:{width:40,height:60,channels:3,background:'#4499aa'}}).jpeg().toBuffer();
  const root=mkdtempSync(path.join(tmpdir(),'card-current-photo-'));
  try {
    const storage=new FileSystemPdfCardStorage(root);
    const id='00000000-0000-4000-8000-000000000001';
    const artifact=await storage.generateCardPdf({schoolId:id,studentId:id,credentialId:id,token:'ab'.repeat(32),studentName:'Registro Sintético'});
    const info={batchId:id,schoolName:'I.E.P. María Parado de Bellido',academicYearName:'2026',levelName:'Primaria',sectionLabel:'A',groupLabel:'1.° A',shiftLabel:'Mañana',cards:[{...artifact,credentialId:id,studentName:'Registro Sintético',studentCode:'00000001',studentPhoto:photo,photoResolved:true,version:1}]};
    const read=(p:string,c:string)=>storage.readPdfArtifact(id,p,c);
    const withPhoto=await renderBatchPrintPdf(info,read,'pvc');
    expect(withPhoto.toString('latin1')).toContain('/W 228 /H 330');
    info.cards[0]={...info.cards[0],studentPhoto:undefined as any};
    // Use an individual PDF for the removal case because the parser rejects batch dimensions.
    const old=await storage.generateCardPdf({schoolId:id,studentId:id,credentialId:id,token:'ab'.repeat(32),studentName:'Registro Sintético',studentPhoto:photo});
    const removed=await renderBatchPrintPdf({...info,cards:[{...info.cards[0],...old}]},read,'pvc');
    expect(removed.toString('latin1')).not.toContain('/W 228 /H 330');
    expect(removed.toString('latin1')).toContain('% StudentCardQR 37');
  } finally {rmSync(root,{recursive:true,force:true});}
});
