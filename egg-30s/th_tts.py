# edge-tts behind the sandbox proxy: trust the proxy CA and route through it, then run the library's tts_zh.py unchanged
import os, sys, runpy, certifi
certifi.where = lambda: '/root/.ccr/ca-bundle.crt'
import edge_tts
_i = edge_tts.Communicate.__init__
def init(self, *a, **k): k.setdefault('proxy', os.environ.get('HTTPS_PROXY')); _i(self, *a, **k)
edge_tts.Communicate.__init__ = init
sys.argv = ['tts_zh.py'] + sys.argv[1:]
runpy.run_path('/root/lemo-opuscar/core/tts/tts_zh.py', run_name='__main__')
