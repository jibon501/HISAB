tasks.register<Exec>("assembleDebug") {
    workingDir = rootDir
    commandLine("npm", "run", "build")
}

tasks.register("build") {
    dependsOn("assembleDebug")
}

tasks.register<Exec>("lintDebug") {
    workingDir = rootDir
    commandLine("npm", "run", "lint")
}

tasks.register("lint") {
    dependsOn("lintDebug")
}
