"""Run the library's edge-tts tool with the proxy's CA: python tts_niwat.py lines.json out_dir"""
import os, ssl, sys, runpy
import edge_tts.communicate as c
c.SSL_CTX = ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE', '/root/.ccr/ca-bundle.crt'))  # edge-tts pins certifi, which lacks the proxy's CA
sys.argv = [sys.argv[0], *sys.argv[1:], '--voice', 'th-TH-NiwatNeural']
runpy.run_path(os.path.join(os.environ['LIB'], 'core/tts/tts_zh.py'), run_name='__main__')
