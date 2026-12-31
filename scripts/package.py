from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED
import json
import os
import shutil
import struct
import subprocess

root = Path(__file__).resolve().parent.parent
parser = ArgumentParser(description='Build Nookmark distribution archives.')
parser.add_argument('--zip-only', action='store_true', help='Build the unpacked-install ZIP without Chrome or a private signing key.')
parser.add_argument('--output-dir', type=Path, default=root / 'dist', help='Destination directory (default: dist/).')
args = parser.parse_args()
chrome_binary = os.environ.get('CHROME_BIN') or shutil.which('google-chrome-stable') or shutil.which('google-chrome') or shutil.which('chromium')
if not args.zip_only and not chrome_binary:
    raise SystemExit('找不到 Chrome，请通过 CHROME_BIN 指定可执行文件。')
esbuild = shutil.which('esbuild')
if not esbuild:
    local = root / 'node_modules' / '.bin' / 'esbuild'
    if local.exists():
        esbuild = str(local)
if not esbuild:
    raise SystemExit('找不到 esbuild，请先执行 npm install。')

files = [root / name for name in ['LICENSE', 'docs/THIRD_PARTY_NOTICES.md', 'manifest.json']]
# Keep the earlier serif assets in the source tree, out of new release bundles.
legacy_fonts = {root / 'extension' / 'fonts' / filename for filename in
                ('sourcehan-regular.woff2', 'sourcehan-semibold.woff2')}
# Package only runtime assets. Reject unexpected files instead of accidentally
# shipping local credentials, backups or symlinks from a developer checkout.
runtime_suffixes = {'.html', '.css', '.js', '.json', '.png', '.jpg', '.jpeg',
                    '.webp', '.gif', '.svg', '.ico', '.woff', '.woff2',
                    '.ttf', '.otf', '.txt'}
for path in sorted((root / 'extension').rglob('*')):
    if path.is_symlink():
        raise SystemExit(f'不支持的扩展文件（符号链接）：{path.relative_to(root)}')
    if path.is_file() and path not in legacy_fonts:
        if any(part.startswith('.') for part in path.relative_to(root / 'extension').parts) or path.suffix.lower() not in runtime_suffixes:
            raise SystemExit(f'不支持的扩展文件：{path.relative_to(root)}')
        files.append(path)
output = args.output_dir.resolve()
output.mkdir(parents=True, exist_ok=True)


def minify(stage):
    # 压缩仅发生在暂存目录内，源码保持原样；顶层标识符不被重命名，跨文件全局名不受影响
    before = after = 0
    for target in sorted((stage / 'extension').iterdir()):
        if target.suffix not in ('.js', '.css'):
            continue
        before += target.stat().st_size
        command = [esbuild, str(target), '--minify', '--allow-overwrite', '--outfile=' + str(target)]
        result = subprocess.run(command, capture_output=True, text=True, timeout=60)
        if result.returncode:
            raise SystemExit('压缩 ' + target.name + ' 失败：' + result.stderr[-2000:])
        after += target.stat().st_size
    manifest = stage / 'manifest.json'
    manifest.write_text(json.dumps(json.loads(manifest.read_text(encoding='utf-8')), separators=(',', ':')), encoding='utf-8')
    return before, after


with TemporaryDirectory(prefix='nookmark-package-') as temporary:
    stage = Path(temporary) / 'nookmark'
    stage.mkdir()
    for source in files:
        destination = stage / source.relative_to(root)
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, destination)
    raw_size, minified_size = minify(stage)
    if not args.zip_only:
        key_directory = root / '.extension-signing'
        key_directory.mkdir(mode=0o700, exist_ok=True)
        key_directory.chmod(0o700)
        key = key_directory / 'nookmark.pem'
        command = [chrome_binary, '--headless', '--no-sandbox', '--no-message-box', '--disable-gpu', '--user-data-dir=' + str(Path(temporary) / 'profile'), '--pack-extension=' + str(stage)]
        if key.exists():
            command.append('--pack-extension-key=' + str(key))
        result = subprocess.run(command, capture_output=True, text=True, timeout=90)
        package = Path(temporary) / 'nookmark.crx'
        if result.returncode or not package.exists():
            raise SystemExit('CRX 打包失败：' + result.stderr[-2000:])
        data = package.read_bytes()
        if data[:4] != b'Cr24' or struct.unpack_from('<I', data, 4)[0] != 3:
            raise SystemExit('生成的文件不是 CRX3。')
        if not key.exists():
            generated_key = Path(temporary) / 'nookmark.pem'
            if not generated_key.exists():
                raise SystemExit('未生成签名密钥。')
            descriptor = os.open(key, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
            with os.fdopen(descriptor, 'wb') as destination:
                destination.write(generated_key.read_bytes())
        key.chmod(0o600)
        shutil.copyfile(package, output / 'nookmark.crx')

    with ZipFile(output / 'nookmark.zip', 'w', ZIP_DEFLATED) as package:
        for source in sorted(stage.rglob('*')):
            if source.is_file():
                package.write(source, source.relative_to(stage))

print('已生成 ' + ('nookmark.zip' if args.zip_only else 'nookmark.crx 和 nookmark.zip') + '，包含 ' + str(len(files)) + ' 个扩展文件。')
print('脚本与样式已压缩：' + format(raw_size) + ' -> ' + format(minified_size) + ' 字节。')
if not args.zip_only:
    print('签名密钥保存在 .extension-signing/nookmark.pem；已排除在 Git 和安装包之外。')
