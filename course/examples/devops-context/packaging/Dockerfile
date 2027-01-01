FROM node:26.7.0-bookworm-slim@sha256:4db36457f406501e6f608802e5da617e5fbd0e80b75901b6a09de1ae5a667d32
WORKDIR /app
COPY src/show.mjs src/label.txt ./
USER node
CMD ["node","show.mjs"]
