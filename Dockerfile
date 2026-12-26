FROM node:22-alpine
WORKDIR /app
COPY package.json LICENSE README.md ./
COPY bin/ ./bin/
COPY src/ ./src/
RUN chmod +x /app/bin/shipcheck.mjs && ln -s /app/bin/shipcheck.mjs /usr/local/bin/shipcheck
ENTRYPOINT ["shipcheck"]
CMD ["--help"]
