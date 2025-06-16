<template>
  <div>
    <img :src="photoUrl" />
    <h4>
      <b>{{ displayName }}</b>
    </h4>
  </div>
</template>

<script>
export default {
  props: ["displayName", "photoUrl"],
};
</script>

<style scoped></style>
