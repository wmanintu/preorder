<template>
  <el-header> test </el-header>
</template>

<script>
export default {
  methods: {
    onBack() {
      this.$router.go(-1);
    },
  },
};
</script>

<style lang="scss" scoped></style>
