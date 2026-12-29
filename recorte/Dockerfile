FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production ONNXRUNTIME_NODE_INSTALL=skip PORT=7000
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
# ORMBG, licença Apache 2.0. A soma garante que o arquivo é exatamente este.
ADD --chmod=644 --checksum=sha256:2830b6f461809cdc7e2f15d19fc1a898b14ad53504640d4147b525d53ebb09c9 https://huggingface.co/onnx-community/ormbg-ONNX/resolve/034e2d884afbab897e10e78fc5bb566b29533fd6/onnx/model.onnx ./modelo.onnx
COPY servidor.mjs ./
USER node
EXPOSE 7000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:7000/saude').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "--expose-gc", "servidor.mjs"]
