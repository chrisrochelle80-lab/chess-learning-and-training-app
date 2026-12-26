import sys
from PIL import Image
out=sys.argv[1]; ims=[Image.open(p).convert('RGB') for p in sys.argv[2:]]
w=max(i.width for i in ims); h=max(i.height for i in ims); s=Image.new('RGB',((w+12)*len(ims),h),'#888')
for k,i in enumerate(ims): s.paste(i,(k*(w+12),0))
s.save(out)
