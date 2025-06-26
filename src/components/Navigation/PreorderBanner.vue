<template>
  <div class="preorder-banner" @click="goToMenuList">
    <h1 class="preorder-text">preorder</h1>
  </div>
</template>

<script>
export default {
  name: 'PreorderBanner',
  methods: {
    goToMenuList() {
      this.$router.push({ name: 'menu-list' })
    },
  },
}
</script>

<style scoped>
.preorder-banner {
  display: flex;
  align-items: center;
  margin-right: auto;
  padding-left: 16px;
}

.preorder-text {
  font-size: 1.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  margin: 0;
  background: linear-gradient(
    90deg,
    #ff6b6b,
    #ff8a50,
    #ffa726,
    #ffb74d,
    #ffc107,
    #ffca28,
    #ffd54f,
    #ffeb3b,
    #fff176,
    #ffee58,
    #ffc107,
    #ff9800,
    #ff8f00,
    #ff6f00,
    #ff5722,
    #f4511e,
    #e64a19,
    #d84315,
    #ff5722
  );
  background-size: 400% 100%;
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: gradientFlow 10s linear infinite;
  cursor: pointer;
  transition: all 0.3s ease;
  user-select: none;
}

.preorder-text:active {
  transform: scale(0.98);
}

@keyframes gradientFlow {
  0% {
    background-position: 100% 0%;
  }
  100% {
    background-position: -300% 0%;
  }
}

/* Fallback for browsers that don't support background-clip: text */
@supports not (-webkit-background-clip: text) {
  .preorder-text {
    background: none;
    color: #ff6b6b;
    -webkit-text-fill-color: unset;
    animation: colorShift 4s linear infinite;
  }
}

@keyframes colorShift {
  0% {
    color: #ff6b6b;
  }
  20% {
    color: #ffa726;
  }
  40% {
    color: #ffeb3b;
  }
  60% {
    color: #ff9800;
  }
  80% {
    color: #ff5722;
  }
  100% {
    color: #ff6b6b;
  }
}
</style>
