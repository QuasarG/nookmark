"""Build local, OFL-licensed Nookmark UI subsets from Source Han Sans SC 2.005 OTFs."""
import argparse
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont


def repertoire():
    # Use the same GB2312 core as the previous UI. Include Latin, Greek, CJK
    # punctuation and every Han character that appears in the bundled UI.
    chars = set(range(0x20, 0x250)) | set(range(0x300, 0x530))
    for start, stop in ((0x1E00, 0x206F), (0x20A0, 0x218F), (0x3000, 0x303F),
                        (0x3040, 0x30FF), (0xFF01, 0xFFEF)):
        chars.update(range(start, stop + 1))
    for hi in range(0xA1, 0xF8):
        for lo in range(0xA1, 0xFF):
            chars.update(map(ord, bytes((hi, lo)).decode('gb2312', 'ignore')))
    for path in (Path(__file__).resolve().parents[1] / 'extension').glob('*'):
        if path.suffix in ('.js', '.css', '.html'):
            chars.update(ord(c) for c in path.read_text(encoding='utf-8') if '\u3400' <= c <= '\u9fff')
    return chars


def build(src, dest, weight, chars):
    font = TTFont(src / f'SourceHanSansSC-{weight}.otf', recalcTimestamp=False)
    opts = subset.Options()
    opts.name_IDs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 16, 17]
    opts.layout_features = ['ccmp', 'kern', 'liga', 'mark', 'mkmk', 'tnum']
    sub = subset.Subsetter(options=opts)
    sub.populate(unicodes=chars)
    sub.subset(font)
    # Respect the original reserved font name in both the SFNT and CFF tables.
    family = 'Nookmark Sans'
    full = f'{family} {weight}'
    postscript = f'NookmarkSans-{weight}'
    names = {1: family if weight == 'Regular' else full, 2: 'Regular',
             3: f'2.005;Nookmark;{postscript}', 4: full, 6: postscript, 16: family, 17: weight}
    table = font['name']
    for key, value in names.items():
        table.removeNames(nameID=key)
        table.setName(value, key, 3, 1, 0x409)
    cff = font['CFF '].cff
    cff.fontNames = [postscript]
    top = cff.topDictIndex[0]
    top.FamilyName, top.FullName = family, full
    for index, fd in enumerate(top.FDArray):
        fd.FontName = f'{postscript}-{index}'
    font.flavor = 'woff2'
    with (dest / f'nookmark-sans-{weight.lower()}.woff2').open('xb') as target:
        font.save(target)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('otf_dir', type=Path)
    parser.add_argument('output_dir', type=Path)
    args = parser.parse_args()
    args.output_dir.mkdir(exist_ok=True, parents=True)
    requested = repertoire()
    for style in ('Regular', 'Medium'):
        build(args.otf_dir, args.output_dir, style, requested)
