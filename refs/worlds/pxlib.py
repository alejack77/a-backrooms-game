from PIL import Image, ImageDraw
import math, random
OL=(26,20,38,255)
def outline(im):
    W,H=im.size; px=im.load(); out=im.copy(); o=out.load()
    for y in range(H):
        for x in range(W):
            if px[x,y][3]==0:
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    X,Y=x+dx,y+dy
                    if 0<=X<W and 0<=Y<H and px[X,Y][3]>0 and px[X,Y]!=OL: o[x,y]=OL; break
    return out
def new(w=64,h=64):
    im=Image.new('RGBA',(w,h),(0,0,0,0)); return im, ImageDraw.Draw(im)
def ell(d,cx,cy,rx,ry,c): d.ellipse([round(cx-rx),round(cy-ry),round(cx+rx),round(cy+ry)],fill=c)
def rect(d,x0,y0,x1,y1,c): d.rectangle([round(x0),round(y0),round(x1),round(y1)],fill=c)
def P(d,x,y,c): d.point((round(x),round(y)),fill=c)
def line(d,pts,c,w=1): d.line([(round(x),round(y)) for x,y in pts],fill=c,width=w)
def poly(d,pts,c): d.polygon([(round(x),round(y)) for x,y in pts],fill=c)
def sheet(frames,fw,fh,cols=4):
    rows=(len(frames)+cols-1)//cols; sh=Image.new('RGBA',(fw*cols,fh*rows),(0,0,0,0))
    for i,f in enumerate(frames): sh.paste(f,((i%cols)*fw,(i//cols)*fh))
    return sh
def shade_ell(d,cx,cy,rx,ry,base,dark,light):
    ell(d,cx,cy,rx,ry,dark); ell(d,cx-rx*0.08,cy-ry*0.1,rx*0.9,ry*0.86,base); ell(d,cx-rx*0.35,cy-ry*0.4,rx*0.32,ry*0.25,light)
def big(im,k=4): return im.resize((im.width*k,im.height*k),Image.NEAREST)
