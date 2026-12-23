# Usage: python scripts/logo-round.py scripts/source/nexgen-ai-logo-round.png public/nexgen-ai-logo.webp 176
# The round NEXGEN AI logo comes on a light grey (#F7F7F7) square. Only that background (light pixels
# connected to the image border) becomes transparent, with a soft ramp so the ring's glow fades out;
# its colour is un-premultiplied against the grey, so the logo itself is unchanged: laid back over
# #F7F7F7 the result matches the original (checked below). Saved square at the size given
# (176 px: 4x the navbar's 44 px).
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
src, out, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
BG, LO = 247.0, 232.0
rgb = np.asarray(Image.open(src).convert('RGB')).astype(np.float64)
lo = rgb.min(axis=2)
labels, _ = ndimage.label(lo >= LO)
edge = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
bg = ndimage.binary_dilation(np.isin(labels, edge[edge > 0]), iterations=2)   # include the anti-aliased rim
alpha = np.where(bg, np.clip((BG - lo) / (BG - LO), 0, 1), 1.0)
a = alpha[..., None]
colour = np.where(a > 0, np.clip((rgb - (1 - a) * BG) / np.maximum(a, 1e-6), 0, 255), 0)
rgba = np.dstack([colour, alpha * 255])

# Self-check at full size: over the original grey it must reproduce the original.
back = colour * a + (1 - a) * BG
err = np.abs(back - rgb)
print('over #F7F7F7: mean error', err.mean().round(3), '| pixels off by >3:', int((err.max(axis=2) > 3).sum()), 'of', err.shape[0] * err.shape[1])
assert err.mean() < 0.5, 'transparent logo does not reproduce the original'

img = Image.fromarray(np.round(rgba).astype(np.uint8), 'RGBA')
# Resize with premultiplied alpha so transparent pixels do not bleed dark fringes.
img = img.convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA')
img.save(out, 'WEBP', quality=90, alpha_quality=90, method=6)
chk = np.asarray(Image.open(out).convert('RGBA'))
print('size', Image.open(out).size, '| corner alpha', chk[2, 2, 3], chk[-3, -3, 3], '| transparent share', round((chk[..., 3] < 8).mean(), 3))
assert chk[2, 2, 3] == 0 and chk[-3, 2, 3] == 0, 'corners are not transparent'
