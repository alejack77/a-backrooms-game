#!/usr/bin/env python3
"""v38: genuinely creepy signature entities. Gore-free. Wrong proportions, too-long limbs,
blank or too-many eyes, unnatural poses. Lifeguard / Clerk / Host stay harmless-looking but unsettling.
Does not touch partygoers or Party Glubbb."""
import sys, math, random
sys.path.insert(0,'/workspace/game/dev/mc')
from pxlib import *
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

OUT=Path('/workspace/game/dev/newassets')
SHOT=Path('/workspace/game/play/v38shots')
SHOT.mkdir(parents=True, exist_ok=True)
random.seed(38)

INK=(16,14,18,255); VOID=(8,6,8,255); PALE=(214,208,202,255)
SKIN=(232,224,216,255); SKIND=(200,188,180,255); SKINL=(244,236,228,255)
TEETH=(214,210,200,255); RED=(160,32,36,255); GREY=(120,122,128,255)

def save(name, frames, fw, fh):
    out=Image.new('RGBA', (fw*len(frames), fh), (0,0,0,0))
    for i,f in enumerate(frames):
        out.paste(outline(f), (i*fw, 0), outline(f))
    out.save(OUT/f'{name}.png')
    print(name, out.size)
    return out

# ---------- THE CRAWLER 128x64, 4 frames ----------
def crawler(fi):
    im,d=new(128,64)
    # long segmented body, too many thin jointed legs, cluster of blank pale eyes
    bob=[0,1,0,-1][fi]; wave=fi
    # body segments, slightly uneven
    cols=[(40,36,38,255),(54,44,46,255),(32,28,30,255)]
    for i,cx in enumerate(range(18,118,10)):
        ry=9+((i+fi)%3); cy=40+bob+(1 if i%2 else -1)
        ell(d,cx,cy,12,ry,cols[i%3]); ell(d,cx-2,cy-3,5,3,(70,60,62,255))
        # too many thin legs, alternating phase
        ph=(fi+i)%4
        ly=cy+ry-1
        for s,dx in ((-1,-6),(1,6)):
            mid=ly+4+(ph%2)*2; foot=ly+12-(ph%2)*3
            line(d,[(cx+dx*0.2,ly),(cx+dx+s,mid),(cx+dx*1.6,foot)], INK, 1)
            P(d,cx+dx*1.6,foot+1,INK)
    # head, too small, shoved to the front, too many eyes
    ell(d,118,36+bob,14,11,(48,40,42,255))
    for i,(ex,ey) in enumerate([(112,32),(118,30),(124,33),(115,36),(121,36),(127,34)]):
        ell(d,ex,ey+bob,2,2,PALE); P(d,ex,ey+bob,VOID)  # blank pale eyes, dark pits
    # a longer feeler
    line(d,[(126,28+bob),(124,18+bob),(128,10+bob-(fi%2))], SKIND, 1)
    return im

# ---------- THE LIFEGUARD (harmless, unsettling) 64x64 ----------
def lifeguard(fi):
    im,d=new(64,64)
    wave=fi  # arm rises unnaturally high
    # legs too long, fading into water
    line(d,[(28,46),(26,62)], SKIND, 2); line(d,[(36,46),(38,62)], SKIND, 2)
    for y in range(50,64):
        for x in (26,27,28,36,37,38):
            P(d,x,y,(180,200,210, max(0,180-(y-50)*20)))
    # red/white shirt, torso a bit too short
    rect(d,24,30,40,46,RED); rect(d,24,30,40,34,(240,240,244,255))
    # head a little too small, almost blank face, eyes too far apart
    ell(d,32,22,8,9,SKIN); ell(d,32,24,6,6,SKINL)
    P(d,26,22,VOID); P(d,27,22,VOID); P(d,38,22,VOID); P(d,39,22,VOID)  # eyes far apart, blank
    # mouth a tiny straight line
    line(d,[(29,28),(35,28)], (80,60,60,255), 1)
    # TOO-LONG waving arm, joints in the wrong place, hand way above the head
    hy=18-wave*4
    line(d,[(24,34),(16,28),(10,hy),(8,hy-6)], SKIND, 2)
    ell(d,8,hy-8,3,3,SKIN)  # hand
    # other arm hangs too low, past the knees
    line(d,[(40,34),(48,48),(50,60)], SKIND, 2)
    ell(d,50,61,2,2,SKIN)
    # whistle on a string
    line(d,[(32,34),(32,40)], INK, 1); P(d,32,41,(220,220,80,255))
    return im

# ---------- THE SUPERVISOR 64x128 ----------
def supervisor(fi):
    im,d=new(64,128)
    lean=[0,2,0,-2][fi]; step=[0,1,0,-1][fi]
    # impossibly long thin legs
    line(d,[(28+lean,70),(24,100),(22,126)], (30,30,36,255), 3)
    line(d,[(36+lean,70),(40,98+step),(44,126)], (30,30,36,255), 3)
    # narrow suit body, too short for the legs
    rect(d,24+lean,38,40+lean,72,(28,28,36,255))
    rect(d,30+lean,40,34+lean,70,(80,80,96,255))  # tie
    # arms too long, one holds a clipboard down by the shin
    line(d,[(24+lean,44),(14,70),(10,100)], SKIND, 2)
    rect(d,6,96,16,110,(220,220,210,255)); line(d,[(8,100),(14,100)], INK, 1)
    line(d,[(40+lean,44),(50,60),(56,86)], SKIND, 2)
    # head too small, TOO MANY tiny eyes in two rows, a thin smile
    ell(d,32+lean,28,9,10,SKIN)
    for ex,ey in [(27,25),(32,24),(37,25),(28,29),(32,28),(36,29)]:
        P(d,ex+lean,ey,VOID); P(d,ex+lean,ey-1,VOID)
    line(d,[(28+lean,34),(36+lean,35)], INK, 1)
    # hair / bald shine
    ell(d,32+lean,20,8,4,(40,36,36,255))
    return im

# ---------- THE ATTENDANT 64x128 ----------
def attendant(fi):
    im,d=new(64,128)
    lur=[0,3,0,-2][fi]; bob=[0,-1,0,1][fi]
    # hospital gown, body too short, legs and arms way too long
    line(d,[(26,64),(20+lur,100),(16,126)], SKIND, 2)
    line(d,[(38,64),(44-lur,98),(50,126)], SKIND, 2)
    # gown
    poly(d,[(22,40),(42,40),(44,68),(20,68)], (230,230,236,255))
    rect(d,30,40,34,66,(200,200,210,255))
    # arms hang below the knees, fingers too long
    line(d,[(22,46),(10,80),(8,110),(6,124)], SKIND, 2)
    line(d,[(6,124),(3,126)], SKIND, 1); line(d,[(6,124),(8,127)], SKIND, 1)
    line(d,[(42,46),(54,78),(58,112),(60,124)], SKIND, 2)
    # face too small on a long neck, blank eyes, mouth a little open
    line(d,[(32,40),(32,28+bob)], SKIND, 2)  # long neck
    ell(d,32,20+bob,7,8,SKIN)
    P(d,28,19+bob,VOID); P(d,36,19+bob,VOID)
    ell(d,32,25+bob,3,2,VOID)  # dark open mouth, no gore
    # a little nurse cap, slightly crooked
    rect(d,26,12+bob,40,16+bob,(240,240,244,255)); P(d,32,14+bob,RED)
    return im

# ---------- THE IDLE 64x64 ----------
def idle(fi):
    im,d=new(64,64)
    on=fi>=2; glow=fi
    # a too-wide dark body, almost a person, almost a car
    ell(d,32,44,22,14,VOID); rect(d,12,36,52,54,(16,16,20,255))
    # two blinding headlight-eyes, slightly different heights (wrong)
    for i,(ex,ey) in enumerate([(18,28),(46,24)]):
        ell(d,ex,ey,6,7,(255,255,230,255) if on else (80,80,60,255))
        if on:
            ell(d,ex,ey,3,4,(255,255,255,255))
            # glare streaks
            line(d,[(ex,ey),(ex-8,ey+10)], (255,255,200,120), 1)
    # a too-thin neck / head suggestion above the lights
    rect(d,28,10,36,22,(24,24,28,255))
    P(d,30,16,PALE); P(d,34,16,PALE)
    # long thin arms hanging like a person standing in front of the lights
    line(d,[(16,40),(8,58)], (30,30,36,255), 2)
    line(d,[(48,40),(58,58)], (30,30,36,255), 2)
    return im

# ---------- THE SCARECROW 64x128 ----------
def scarecrow(fi):
    im,d=new(64,128)
    # still vs hop: frames 0 still, 1-3 lean closer
    lean=[0,3,6,2][fi]
    straw=(160,120,48,255); strawd=(110,80,28,255)
    # post
    rect(d,30,50,34,126,(90,70,40,255))
    # too-long straw arms, one much longer, fingers like twigs
    line(d,[(32,58),(10-lean,70),(2,90),(0,110)], strawd, 3)
    for k in range(4):
        line(d,[(0,110),(0-k,120+k//2)], straw, 1)
    line(d,[(32,58),(54+lean,64),(62,86),(63,100)], strawd, 3)
    for k in range(4):
        line(d,[(63,100),(63+k//2,112)], straw, 1)
    # body of rags, too narrow
    poly(d,[(22,54),(42,54),(46,90),(18,90)], (80,50,40,255))
    # head: burlap, too big, button eyes uneven, stitched smile too wide
    ell(d,32+lean//2,36,14,16,straw)
    P(d,24+lean//2,32,VOID); P(d,25+lean//2,32,VOID)  # small button
    ell(d,40+lean//2,30,3,4,VOID)                      # bigger, higher
    # stitched smile, too wide, going up one side
    line(d,[(22+lean//2,44),(32+lean//2,46),(44+lean//2,40)], INK, 1)
    for x in range(22,45,3):
        P(d,x+lean//2,45,INK)
    # hat
    rect(d,20+lean//2,18,44+lean//2,24,INK); rect(d,16+lean//2,22,48+lean//2,26,INK)
    return im

# ---------- THE BELOW 128x128 ----------
def below(fi):
    im,d=new(128,128)
    rise=[0,6,12,4][fi]
    # a tall dark mass under / in the water, too many pale eyes, too-long reaching arms
    poly(d,[(40,120),(88,120),(80,60-rise),(64,40-rise),(48,60-rise)], VOID)
    ell(d,64,70-rise,28,36,(16,18,28,255))
    # pale face far too high
    ell(d,64,36-rise,16,18,(180,190,200,255))
    # too many eyes
    for ex,ey in [(54,30),(64,28),(74,30),(58,36),(70,36),(50,38),(78,38)]:
        ell(d,ex,ey-rise,3,3,PALE); P(d,ex,ey-rise,VOID)
    # mouth a dark slit
    line(d,[(56,48-rise),(72,50-rise)], VOID, 2)
    # too-long limbs reaching up out of the body
    line(d,[(48,70-rise),(30,40-rise),(18,16-rise),(10,4)], (20,24,36,255), 3)
    line(d,[(80,70-rise),(100,44-rise),(114,20-rise),(124,6)], (20,24,36,255), 3)
    # suggestion of more arms
    line(d,[(60,80-rise),(40,90),(20,110)], (16,18,28,255), 2)
    line(d,[(68,80-rise),(90,92),(110,112)], (16,18,28,255), 2)
    return im

# ---------- THE HALL FACE 128x128 ----------
def hallface(fi):
    im,d=new(128,128)
    jit=[0,2,-1,3][fi]
    # grey face filling the frame, features in the wrong places
    ell(d,64+jit,64,58,60,GREY)
    ell(d,64+jit,70,50,48,(90,92,96,255))
    # too many eyes, some too high, one too low
    eyes=[(40,40),(64,32),(88,42),(50,58),(78,56),(64,72),(30,60),(98,62)]
    for i,(ex,ey) in enumerate(eyes):
        rx=6 if i<3 else 4
        ell(d,ex+jit,ey,rx,rx+1,PALE if i!=5 else VOID)
        P(d,ex+jit,ey,VOID)
        if i==5:  # a low dark eye
            ell(d,ex+jit,ey,5,4,VOID)
    # mouth too wide, slightly off-center, not gory
    poly(d,[(28+jit,96),(100+jit,90),(96+jit,104),(36+jit,108)], VOID)
    # a few pale teeth, evenly spaced, too many
    for x in range(34,96,6):
        rect(d,x+jit,96,x+2+jit,102,TEETH)
    return im

# ---------- THE HOST (friendly, unsettling) 64x64 ----------
def host(fi):
    im,d=new(64,64)
    bob=[0,-1,0,-2][fi]
    # pastel party colors, but the smile is too wide and the arms are too long
    BODY=(255,170,190,255); BODD=(220,120,150,255)
    ell(d,32,38+bob,16,16,BODY)
    ell(d,32,42+bob,10,8,(255,210,220,255))
    # head
    ell(d,32,22+bob,13,12,BODY)
    # eyes a little too big, shiny, staring
    for ex in (26,38):
        ell(d,ex,20+bob,5,6,INK); P(d,ex-1,18+bob,(255,255,255,255)); P(d,ex+1,21+bob,(255,255,255,255))
    # TOO-WIDE smile, past the cheeks, two tiny teeth
    poly(d,[(18,26+bob),(46,26+bob),(44,32+bob),(20,32+bob)], (40,16,20,255))
    P(d,28,28+bob,TEETH); P(d,36,28+bob,TEETH)
    # party hat
    poly(d,[(26,12+bob),(32,0+bob),(38,12+bob)], (80,160,255,255))
    P(d,32,0+bob,(255,230,80,255))
    # too-long thin arms, one offering a slice of cake
    line(d,[(18,36+bob),(8,30+bob),(2,20+bob)], BODD, 2)
    # cake slice in the raised hand
    poly(d,[(0,16+bob),(8,16+bob),(4,8+bob)], (255,150,190,255)); rect(d,1,14+bob,7,17+bob,(255,224,150,255))
    line(d,[(46,36+bob),(56,48+bob),(60,60)], BODD, 2)
    # stubby feet
    ell(d,24,54+bob,5,3,BODD); ell(d,40,54+bob,5,3,BODD)
    return im

# ---------- THE PRESSURE 64x128 ----------
def pressure(fi):
    im,d=new(64,128)
    hiss=[0,2,0,-2][fi]
    rust=(130,70,40,255); rustd=(80,40,24,255); rustl=(180,110,70,255)
    # pipe-legs, joints in the wrong places, one leg much longer
    line(d,[(26,70),(18,96),(22,126)], rustd, 4)
    line(d,[(38,70),(48,90),(50,110),(46,126)], rustd, 4)
    # torso of tanks and pipes, too narrow, valves sticking out
    ell(d,32,52,14,20,rust); rect(d,22,44,42,70,rustd)
    ell(d,22,50,5,5,rustl); ell(d,42,58,4,4,rustl)
    # long pipe-arms, elbows bending the wrong way
    line(d,[(22,50),(8,40-hiss),(4,70),(6,110)], rust, 3)
    line(d,[(42,50),(56,36-hiss),(60,64),(58,108)], rust, 3)
    # valve / gauge for a head: one huge pressure-gauge eye
    ell(d,32,22,12,14,rustl)
    ell(d,32,22,9,9,(220,220,200,255))
    ell(d,32,22,3,3,INK)
    line(d,[(32,22),(36,16)], INK, 1)  # needle
    # steam puffs
    if fi%2:
        for i,p in enumerate([(8,28),(12,22),(54,24)]):
            ell(d,p[0],p[1],3+i,3,(220,220,220,160))
    return im

# ---------- THE CLERK (harmless, unsettling) 64x64 ----------
def clerk(fi):
    im,d=new(64,64)
    rec=[0,1,0,-1][fi]
    # grocery vest, body a bit too tall and thin, arms too long, face too still
    # legs
    line(d,[(28,46),(26,62)], (40,32,80,255), 2)
    line(d,[(36,46),(38,62)], (40,32,80,255), 2)
    # body / vest
    rect(d,24,28,40,48,(40,80,50,255))
    rect(d,30,28,34,46,(220,220,80,255))  # yellow stripe
    # head, blank almost-smile that does not move, eyes a little too high
    ell(d,32,18,9,10,SKIN)
    P(d,28,14,VOID); P(d,29,14,VOID); P(d,36,14,VOID); P(d,37,14,VOID)
    line(d,[(28,22),(36,22)], (80,60,60,255), 1)  # still smile, same every frame
    # TOO-LONG arms, extra joint, stacking a can
    line(d,[(24,32),(12,24-rec),(4,16-rec)], SKIND, 2)
    ell(d,4,14-rec,3,3,(200,60,60,255))  # a can
    line(d,[(40,32),(52,36+rec),(60,50)], SKIND, 2)
    ell(d,60,52,2,2,SKIN)
    # name tag
    rect(d,34,34,40,38,(240,240,240,255))
    return im

# generate all
sheets={}
sheets['br_crawler']=save('br_crawler',[crawler(i) for i in range(4)],128,64)
sheets['sig_lifeguard']=save('sig_lifeguard',[lifeguard(i) for i in range(4)],64,64)
sheets['sig_supervisor']=save('sig_supervisor',[supervisor(i) for i in range(4)],64,128)
sheets['sig_attendant']=save('sig_attendant',[attendant(i) for i in range(4)],64,128)
sheets['sig_idle']=save('sig_idle',[idle(i) for i in range(4)],64,64)
sheets['sig_scarecrow']=save('sig_scarecrow',[scarecrow(i) for i in range(4)],64,128)
sheets['th_figure']=save('th_figure',[below(i) for i in range(4)],128,128)
sheets['lo_monster']=save('lo_monster',[hallface(i) for i in range(4)],128,128)
sheets['sig_host']=save('sig_host',[host(i) for i in range(4)],64,64)
sheets['sig_pressure']=save('sig_pressure',[pressure(i) for i in range(4)],128 if False else 64,128)
sheets['sig_clerk']=save('sig_clerk',[clerk(i) for i in range(4)],64,64)

# contact sheet: 4x3, each cell 136x160, label, 3x zoom at the end
names=[
    ('THE CRAWLER','br_crawler',128,64),
    ('THE LIFEGUARD','sig_lifeguard',64,64),
    ('THE SUPERVISOR','sig_supervisor',64,128),
    ('THE ATTENDANT','sig_attendant',64,128),
    ('THE IDLE','sig_idle',64,64),
    ('THE SCARECROW','sig_scarecrow',64,128),
    ('THE BELOW','th_figure',128,128),
    ('THE HALL FACE','lo_monster',128,128),
    ('THE HOST','sig_host',64,64),
    ('THE PRESSURE','sig_pressure',64,128),
    ('THE CLERK','sig_clerk',64,64),
]
CW,CH=140,168
cols,rows=4,3
sheet=Image.new('RGBA',(CW*cols,CH*rows),(16,12,18,255))
dr=ImageDraw.Draw(sheet)
for i,(label,key,fw,fh) in enumerate(names):
    r,c=divmod(i,cols) if False else (i//cols,i%cols)
    sh=sheets[key]
    fr=sh.crop((0,0,fw,fh))
    # fit into 128x136
    scale=min(128/fw,136/fh)
    nw,nh=max(1,int(fw*scale)),max(1,int(fh*scale))
    fr=fr.resize((nw,nh),Image.NEAREST)
    x=c*CW+(CW-nw)//2; y=r*CH+(CH-24-nh)//2
    sheet.paste(fr,(x,y),fr)
    # label
    tw=dr.textlength(label) if hasattr(dr,'textlength') else len(label)*6
    dr.text((c*CW+(CW-tw)//2, r*CH+CH-16), label, fill=(240,230,200,255))
sheet.save(SHOT/'creatures_sheet_v38.png')
big(sheet,3).save(SHOT/'creatures_sheet_v38_3x.png')
print('contact sheet', sheet.size)
