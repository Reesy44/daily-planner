# Called by build.js: tells print programs to use both sides, long edge, actual size (the card: one side).
import sys, glob, os, pymupdf
n=0
for f in glob.glob(sys.argv[1]+'/*.pdf'):
    d=pymupdf.open(f); card='card' in os.path.basename(f).lower()
    d.xref_set_key(d.pdf_catalog(),'ViewerPreferences','<</DisplayDocTitle true/PrintScaling/None/Duplex/%s>>'%('Simplex' if card else 'DuplexFlipLongEdge'))
    d.saveIncr(); d.close(); n+=1
print('print settings stored in',n,'files')
