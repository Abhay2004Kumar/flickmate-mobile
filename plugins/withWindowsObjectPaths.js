const { withAppBuildGradle } = require('expo/config-plugins')

// Shorten generated native object names before the Windows Ninja path limit.
module.exports = (config) =>
  withAppBuildGradle(config, (project) => {
    if (process.platform !== 'win32' || project.modResults.language !== 'groovy') return project
    const gradle = project.modResults.contents
    if (!gradle.includes('CMAKE_OBJECT_PATH_MAX')) {
      project.modResults.contents = gradle.replace(
        /defaultConfig\s*\{/,
        '$&\n        externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=253" } }',
      )
    }
    return project
  })
