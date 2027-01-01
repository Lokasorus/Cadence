FROM node:26.7.0-bookworm-slim@sha256:4db36457f406501e6f608802e5da617e5fbd0e80b75901b6a09de1ae5a667d32
WORKDIR /app
COPY report.mjs ./
RUN chmod 755 /app && mkdir /reports && chown node:node /reports && chmod 700 /reports
USER node
CMD ["node","report.mjs","/reports"]
