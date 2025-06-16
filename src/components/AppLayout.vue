<template>
  <div class="common-layout">
    <el-container>
      <el-header><slot name="header"></slot></el-header>
      <el-main>
        <slot name="main"></slot>
      </el-main>
    </el-container>
  </div>
</template>
