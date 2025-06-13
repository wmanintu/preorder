<template>
  <div>
    <el-col class="card">
      <div class="title-text">
        Pre<br />
        Order
      </div>
      <el-button
        type="primary"
        @click.prevent="handleSignInFacebook"
        :loading="userLoading"
      >
        <i class="fab fa-facebook"></i> Sign in with Facebook
      </el-button>
    </el-col>
  </div>
</template>

<script>
import { mapGetters } from "vuex";
import { auth } from "../config/firebase";
import {
  FacebookAuthProvider,
  signInWithRedirect,
  getRedirectResult,
} from "firebase/auth";
import { ElMessage } from "element-plus";

export default {
  computed: {
    ...mapGetters({
      userLoading: "Users/getLoading",
    }),
  },
  async created() {
    try {
      let result = await getRedirectResult(auth);
      let user = auth.currentUser;
      if (result && result.credential && user) {
        this.$router.push({ name: "menu-list" });
      }
    } catch (error) {
      ElMessage.error(error.message);
    }
  },
  methods: {
    handleSignInFacebook() {
      let provider = new FacebookAuthProvider();
      signInWithRedirect(auth, provider);
    },
  },
};
</script>

<style scoped>
.card {
  text-align: center;
  padding: 20px;
  background-color: #fff;
  -webkit-transition: 0.3s;
  transition: 0.3s;
  border-radius: 4px;
}
.title-text {
  font-size: 130px;
  font-weight: bold;
  margin: 25px 0px;
}
@media only screen and (max-width: 320px) {
  .title-text {
    font-size: 90px;
  }
}
</style>
