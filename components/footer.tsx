'use client'

import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { FaTelegram } from 'react-icons/fa'
import { FiInstagram } from 'react-icons/fi'
import { FaWhatsapp } from 'react-icons/fa6'
import Banner from './ui/Banner'

const Footer: React.FC = () => {
  return (
    <footer className=" container max-w-2xl lg:max-w-7xl   mx-auto  text-neutral-500 dark:text-neutral-300 static bottom-0 mt-20  border-lcard dark:border-dcard p-5">
      {/* <Banner /> */}

      <div className="flex  justify-between flex-wrap  px-5 max-md:space-y-5 md:space-x-5  ">
        <div className="flex gap-1 flex-wrap">
          <div className="size-16">
            <a
              referrerPolicy="origin"
              rel="noopener"
              aria-label="enamad"
              title="enamad"
              target="_blank"
              href="https://trustseal.enamad.ir/?id=676467&Code=D9AtshITMsWD7xr8ZQweznQrxmkFpaJN"
            >
              <img
                referrerPolicy="origin"
                src="https://trustseal.enamad.ir/logo.aspx?id=676467&Code=D9AtshITMsWD7xr8ZQweznQrxmkFpaJN"
                alt=""
                className="cursor-pointer"
                data-code="D9AtshITMsWD7xr8ZQweznQrxmkFpaJN"
              />
            </a>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-1">
              <Link
                href="/"
                className="font-blanka font-bold hover:text-black dark:hover:text-white duration-500 "
              >
                <h1>ATLAS DOOR</h1>
              </Link>
              <div className=" text-[10px] md:text-[10px]  mt-3 space-x-3 flex">
                <p className=" text-[10px] md:text-[10px] ">
                  حق کپی رایت فقط با ذکر نام پیگرد قانونی ندارد
                </p>
                <Link href="/privacy-policy">سیاست حفظ حریم خصوصی</Link>
                <Link href="/about-us">درباره ی ما</Link>
              </div>
            </div>
            <div className="flex flex-wrap gap-1 text-sm">
              <h2 className="">تهران اتوبان آزادگان آهن مکان فاز ۳ مرکزی پلاک ۶۸۲</h2> -
              <div className="flex gap-2 text-xs">
                <a
                  href="tel:09354941488"
                  className=" underline decoration-2 "
                  onClick={() => {
                    navigator.clipboard.writeText('09354941488')
                  }}
                >
                  0935-494-1488
                </a>
                <a
                  href="tel:09901196140"
                  className=" underline decoration-2 "
                  onClick={() => {
                    navigator.clipboard.writeText('09901196140')
                  }}
                >
                  0990-119-6140
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="flex  gap-5 my-auto text-2xl">
          <a
            className=""
            href="https://rubika.ir/Atlasdoor96"
            target="_blank"
            rel="noopener noreferrer"
            title="rubika"
          >
            <Image
              width={36}
              height={36}
              src="/icon/rubikaLight.png"
              className="size-6 "
              alt="rubika icon"
            />
          </a>
          <a
            className=" duration-500"
            href="https://t.me/Atlasdoor96"
            target="_blank"
            rel="noopener noreferrer"
            title="telegram"
          >
            <FaTelegram />
          </a>
          <a
            className=" duration-500"
            href="https://www.instagram.com/atlasshishe96"
            target="_blank"
            rel="noopener noreferrer"
            title="instagram"
          >
            <FiInstagram />
          </a>
          <a
            className="duration-500"
            href="https://wa.me/+989334922498"
            target="_blank"
            rel="noopener noreferrer"
            title="WhatsApp"
          >
            <FaWhatsapp />
          </a>
        </div>
      </div>
    </footer>
  )
}

export default Footer
