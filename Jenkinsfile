// Organisation pipeline (Jenkins multibranch + Bitbucket). Not used during the GitHub trial.
// Needs: NodeJS tool 'node-22', SonarScanner tool + 'SonarQube' server, credentials 'jfrog-npm-token', 'jfrog-deploy', 'deploy-ssh'.
pipeline {
  agent { label 'linux-node' }
  tools { nodejs 'node-22' }
  options { timestamps(); disableConcurrentBuilds(); buildDiscarder(logRotator(numToKeepStr: '30')) }
  environment {
    APP_NAME     = 'gfk-starter'
    JFROG_URL    = 'https://<org>.jfrog.io/artifactory'
    JFROG_REPO   = 'frontend-releases-local'
    DEPLOY_DIR   = '/opt/apps/gfk-starter'
  }
  stages {
    stage('Install') {
      steps {
        withCredentials([string(credentialsId: 'jfrog-npm-token', variable: 'JFROG_NPM_TOKEN')]) { sh 'npm ci' }
      }
    }
    stage('Test') {
      steps {
        sh 'npm test -- --coverage'
        sh 'npm run test:server'
      }
    }
    stage('SonarQube') {
      steps {
        script { def scanner = tool 'SonarScanner'; withSonarQubeEnv('SonarQube') { sh "${scanner}/bin/sonar-scanner" } }
        timeout(time: 10, unit: 'MINUTES') { waitForQualityGate abortPipeline: true }
      }
    }
    stage('Build & package') {
      steps {
        sh 'npm run build'
        sh 'npm run package'
        script { env.APP_VERSION = sh(script: "node -p \"require('./package.json').version\"", returnStdout: true).trim() }
        archiveArtifacts artifacts: 'release/*.tgz'
      }
    }
    stage('Upload to Artifactory') {
      when { anyOf { branch 'main'; branch 'develop' } }
      steps {
        withCredentials([usernamePassword(credentialsId: 'jfrog-deploy', usernameVariable: 'JF_USER', passwordVariable: 'JF_PASSWORD')]) {
          sh 'jf rt upload "release/*.tgz" "$JFROG_REPO/$APP_NAME/$APP_VERSION/" --url "$JFROG_URL" --user "$JF_USER" --password "$JF_PASSWORD"'
        }
      }
    }
    stage('Deploy DEV') {
      when { branch 'develop' }
      steps { deployTo('dev-vm.example.internal', 'development') }
    }
    stage('Deploy UAT') {
      when { branch 'main' }
      steps { input message: 'Deploy to UAT?'; deployTo('uat-vm.example.internal', 'uat') }
    }
    stage('Deploy PROD') {
      when { branch 'main' }
      steps { input message: 'Deploy to PRODUCTION?'; deployTo('prod-vm.example.internal', 'production') }
    }
  }
}

def deployTo(String host, String pm2Env) {
  sshagent(['deploy-ssh']) {
    sh """
      scp -o StrictHostKeyChecking=no release/${APP_NAME}-${APP_VERSION}.tgz deploy@${host}:/tmp/
      ssh deploy@${host} '
        set -e
        mkdir -p ${DEPLOY_DIR}/releases && cd ${DEPLOY_DIR}/releases
        tar xzf /tmp/${APP_NAME}-${APP_VERSION}.tgz && rm /tmp/${APP_NAME}-${APP_VERSION}.tgz
        mv -T ${APP_NAME}-${APP_VERSION} ${APP_VERSION} 2>/dev/null || true
        (cd ${APP_VERSION}/server && npm ci --omit=dev)
        PREVIOUS=\$(readlink -f ${DEPLOY_DIR}/current || true)
        ln -sfn ${DEPLOY_DIR}/releases/${APP_VERSION} ${DEPLOY_DIR}/current
        cd ${DEPLOY_DIR}/current && pm2 startOrReload ecosystem.config.cjs --env ${pm2Env} --update-env && pm2 save
        PORT=\$(node -p "require(\\"./ecosystem.config.cjs\\").apps[0].env.PORT")
        sleep 3; curl -fsS http://localhost:\$PORT/health || { echo rollback; [ -n "\$PREVIOUS" ] && ln -sfn "\$PREVIOUS" ${DEPLOY_DIR}/current && cd ${DEPLOY_DIR}/current && pm2 startOrReload ecosystem.config.cjs --env ${pm2Env} --update-env; exit 1; }
      '
    """
  }
}
