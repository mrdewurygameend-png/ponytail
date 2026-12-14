import sys, ssl, asyncio, edge_tts.communicate as c, edge_tts
c.SSL_CTX = ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt")
text, out, rate, pitch = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
asyncio.run(edge_tts.Communicate(text, "th-TH-NiwatNeural", rate=rate, pitch=pitch).save(out))
