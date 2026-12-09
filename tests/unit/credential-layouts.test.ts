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
        schoolName:'I.E. Demo Cloudflare · Datos Ficticios',studentName:'Registro Sintético',studentCode:'00000295'});
      cards.push({...artifact,credentialId,studentName:'Registro Sintético',studentCode:'00000295',version:2});
    }
    const info={batchId:schoolId,schoolName:'I.E. Demo Cloudflare · Datos Ficticios',academicYearName:'2026',levelName:'Primaria',sectionLabel:'A',groupLabel:'4.° C',shiftLabel:'Primaria · Mañana',cards};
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
