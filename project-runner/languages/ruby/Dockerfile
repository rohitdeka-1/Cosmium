ARG BASE_IMAGE=cosmium-project-session:local
FROM ${BASE_IMAGE}
USER root
RUN apk add --no-cache ruby ruby-bundler ruby-dev build-base yaml-dev sqlite-dev libxml2-dev libxslt-dev tzdata \
    && gem install rails --version 7.2.2.1 --no-document
USER node
