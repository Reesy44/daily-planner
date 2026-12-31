# python look.py <pdf> <first page of the spread, from 1> <out.png> [dpi]   Two facing pages as one picture.
import sys, pymupdf
d=pymupdf.open(sys.argv[1]); p=int(sys.argv[2])-1; dpi=int(sys.argv[4]) if len(sys.argv)>4 else 110
o=pymupdf.open(); pg=o.new_page(width=1224,height=792)
for i in (0,1): pg.show_pdf_page(pymupdf.Rect(612*i,0,612*(i+1),792),d,p+i)
pg.draw_line((612,0),(612,792),color=(.8,.8,.8),width=.5)
pg.get_pixmap(dpi=dpi).save(sys.argv[3])
