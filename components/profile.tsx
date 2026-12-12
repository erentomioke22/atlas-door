import React, { useState } from "react";
import Link from "next/link";
import ImageCom from "./ui/Image";
import DropDrawer from "./ui/dropdrawer";
import Darkmode from "./ui/darkmode";
import type { ServerSession } from '@/lib/get-session';
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Route } from "next";
import { useEcommerce } from '@payloadcms/plugin-ecommerce/client/react'
interface ProfileProps {
  session: ServerSession;
}

const Profile: React.FC<ProfileProps> = ({ session }) => {

  
  const [close, setClose] = useState(false);
  const router = useRouter()
  const { onLogout } = useEcommerce()
  async function handleSignOut() {
    const { error } = await authClient.signOut();
    if (error) {
      toast.error(error.message || "مشکلی در فرایند خروج پیش آمده");
    } else {
      onLogout()
      toast.success("خروج از حساب با موفقیت انجام شد");
      router.refresh();
    }
  }

  return (
    <DropDrawer
      title={
        !session?.user?.image ? (
          <div className="h-9 w-9 rounded-xl bg-linear-to-tr from-redorange to-yellow" />
        ) : (
          <div className="relative h-9 w-9 overflow-hidden">
            <ImageCom
              src={session.user.image}
              alt={`${session.user.name ?? "user"} avatar`}
              layout="natural"   // ← مهم
              className="rounded-xl h-9 w-9"
            />
          </div>
        )
      }
      close={close}
      className={"right-0 w-65"}
      disabled={!session}
    >
      {!session?.user?.emailVerified  &&
       <p className="text-[12px] text-redorange max-w-72  sm:max-w-52 px-3 md:mx-auto">ایمیل تایید به آدرس ایمیل شما ارسال شده لطفا ایمیلتان را تایید کنید</p>
      }
      <div className=" flex  max-sm:mt-5  p-3   mx-3  rounded-2xl  gap-2 truncate duration-300">
      {!session?.user?.image ? (
  <div className="h-12 w-12 rounded-xl bg-linear-to-tr from-redorange to-yellow" />
) : (
  <div className="relative h-12 w-12 overflow-hidden">
  <ImageCom
    className="rounded-xl h-12 w-12"
    src={session.user.image}
    alt={`${session.user.name ?? "user"} avatar`}
    layout="natural"   // ← مهم
  />
  </div>
)}
        <div className=" truncate ">
          <p className="text-sm  text-black dark:text-white truncate capitalize">{session?.user?.displayName || session?.user?.name}</p>
          <p className="text-sm text-end text-neutral-500 dark:text-neutral-300 truncate ">{session?.user?.email}</p>
        </div>
      </div>


      <div className="flex flex-col text-start text-[12px] space-y-2 mt-2 px-3">
        {session?.user?.role === "admin" && (
            // <Link 
            //   href={"/studio"}   
            //   onClick={() => { setClose(!close); }}
            //   className={"profile-link"} >
            //   <span>استودیو</span>
            // </Link>

            <Link 
              href={"/admin" as Route}   
              onClick={() => { setClose(!close); }}
              className={" profile-link"} >
              <span>ادمین</span>
            </Link>

            // <Link 
            //   href={"/admin/glass-orders"}   
            //   onClick={() => { setClose(!close); }}
            //   className={" profile-link"} >
            //   <span>سفارشات شیشه</span>
            // </Link>
        )}

        <div>
          <Darkmode name={true}/>
        </div>

        <Link
          onClick={() => { setClose(!close); }}
          href={`/${session?.user?.name}/orders`}
          className={"profile-link"}           >
          <span>سفارشات</span>
        </Link>
        <Link
          onClick={() => { setClose(!close); }}
          href={`/${session?.user?.name}/setting`}
          className={"profile-link"}           >
          <span>تنظيمات</span>
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          className={"flex justify-between py-2 w-full  px-3 text-lg sm:text-sm   rounded-lg  hover:bg-lcard dark:hover:bg-dcard  text-orange duration-500"}           >
          <span>خروج از حساب</span>
        </button>
      </div>
    </DropDrawer>
  );
};

export default Profile;