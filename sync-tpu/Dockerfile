FROM mcr.microsoft.com/playwright:v1.51.1-noble
WORKDIR /app
RUN npm install --no-audit --no-fund playwright@1.51.1
COPY sync.cjs .
RUN install -d -o pwuser -g pwuser /schedule
USER pwuser
CMD ["node", "sync.cjs"]
